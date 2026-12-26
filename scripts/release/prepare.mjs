import { execFile } from "node:child_process";
import { lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve, sep } from "node:path";
import { promisify } from "node:util";
import { z } from "zod";
import { digest, json, packageIdentity } from "./plan.mjs";

const execute = promisify(execFile);
const ignored = new Set(["node_modules", "dist", ".git", ".next", ".artifacts", ".DS_Store"]);
const packSchema = z.array(z.object({
  name: z.string(), version: z.string(), filename: z.string(), integrity: z.string(),
  files: z.array(z.object({ path: z.string(), size: z.number() }).passthrough()),
}).passthrough()).length(1);

export async function runCommand(command, args, cwd) {
  const { stdout } = await execute(command, args, {
    cwd, timeout: 300_000, maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", npm_config_update_notifier: "false" },
  });
  return stdout;
}

async function write(path, text) { await mkdir(dirname(path), { recursive: true }); await writeFile(path, text); }

async function snapshot(root, stage, plan) {
  const files = [];
  async function copy(path) {
    const name = path.split("/").at(-1);
    if (ignored.has(name) || name.startsWith(".env") || name === ".npmrc" || name.endsWith(".tsbuildinfo")) return;
    const source = join(root, path);
    const info = await lstat(source);
    if (info.isSymbolicLink()) throw new Error(`Release sources must not contain symlinks: ${path}.`);
    if (info.isDirectory()) {
      for (const child of (await readdir(source)).sort()) await copy(`${path}/${child}`);
    } else if (info.isFile()) {
      const bytes = await readFile(source);
      files.push({ path, sha256: digest(bytes) });
      await write(join(stage, path), bytes);
    } else throw new Error(`Unsupported release source type: ${path}.`);
  }
  for (const entry of (await readdir(root)).filter(name => /^tsconfig(?:\.[a-z-]+)?\.json$/.test(name)).sort()) await copy(entry);
  for (const pkg of plan.packages) await copy(pkg.directory);
  for (const proposal of plan.proposals) {
    const current = await readFile(join(root, proposal.path));
    if (digest(current) !== proposal.beforeSha256) throw new Error(`Source changed during release preparation: ${proposal.path}.`);
    files.push({ path: proposal.path, sha256: proposal.beforeSha256, proposedSha256: digest(proposal.content) });
    await write(join(stage, proposal.path), proposal.content);
  }
  return files;
}

function exportPaths(value) {
  if (typeof value === "string") return [value];
  if (value === null || value === undefined) return [];
  if (Array.isArray(value) || typeof value !== "object") throw new Error("Unsupported package export structure.");
  return Object.values(value).flatMap(exportPaths);
}

export function inspectPack(pkg, packed) {
  if (packed.name !== pkg.name || packed.version !== pkg.version || packed.filename !== pkg.filename) throw new Error(`Packed identity does not match ${pkg.name}@${pkg.version}.`);
  const files = new Set(packed.files.map(file => file.path));
  for (const path of files) if (path.startsWith("/") || path.split("/").includes("..") || path.split("/").some(part => part === ".npmrc" || part.startsWith(".env"))) throw new Error(`Unsafe packed path: ${path}.`);
  const required = ["package.json", "PROVENANCE.md", ...exportPaths(pkg.manifest.exports), pkg.manifest.main, pkg.manifest.types].filter(Boolean);
  if (required.length === 2) throw new Error(`Package has no declared entry points: ${pkg.name}.`);
  for (const path of required) {
    if (path.includes("*") || !files.has(path.replace(/^\.\//, ""))) throw new Error(`Missing or unsupported packed export ${pkg.name}: ${path}.`);
  }
  if (pkg.manifest.files?.includes("licenses") && ![...files].some(path => path.startsWith("licenses/"))) throw new Error(`Missing third-party notices: ${pkg.name}.`);
}

export async function prepareRelease({ root, plan, output, pack = false, run = runCommand, progress = () => {}, registryCheck }) {
  root = await realpath(root); output = resolve(output);
  if (output === root || root.startsWith(output + sep)) throw new Error("Release output must not replace the source checkout.");
  try { await lstat(output); throw new Error(`Output already exists: ${output}.`); } catch (error) { if (error.code !== "ENOENT") throw error; }
  await mkdir(dirname(output), { recursive: true });
  output = join(await realpath(dirname(output)), basename(output));
  if (plan.packages.some(pkg => output === join(root, pkg.directory) || output.startsWith(join(root, pkg.directory) + sep))) throw new Error("Release output must be outside package source directories.");
  const lock = output + ".lock";
  await mkdir(lock);
  let staging;
  try {
    try { await lstat(output); throw new Error(`Output already exists: ${output}.`); } catch (error) { if (error.code !== "ENOENT") throw error; }
    staging = await mkdtemp(join(dirname(output), ".evenkit-release-"));
    const prepared = join(staging, "result");
    await mkdir(prepared);
    for (const proposal of plan.proposals) await write(join(prepared, "proposals", proposal.path), proposal.content);
    await write(join(prepared, "release-notes.md"), plan.notes);
    await write(join(prepared, "migration.md"), plan.migration);
    await write(join(prepared, "candidate.json"), json(plan.config));
    const report = {
      schemaVersion: 1, status: pack ? "preparing" : "planned", publication: "not-performed",
      distribution: plan.config.distribution, publicationPolicy: plan.publicationPolicy,
      version: plan.config.version, tag: plan.config.tag, registry: plan.config.registry,
      packages: plan.packages.map(packageIdentity),
      proposals: plan.proposals.map(({ content, ...proposal }) => ({ ...proposal, proposedSha256: digest(content) })),
      blockers: plan.blockers, commands: [],
    };
    if (registryCheck) report.registryCheck = registryCheck;
    if (pack) {
      const stage = join(staging, "source");
      await mkdir(stage);
      report.sourceFiles = await snapshot(root, stage, plan);
      async function command(args, cwd = stage) {
        progress(`npm ${args.join(" ")}`);
        report.commands.push({ command: "npm", args, directory: cwd === stage ? "." : cwd.slice(stage.length + 1) });
        return run("npm", args, cwd);
      }
      const lockHash = digest(await readFile(join(stage, "package-lock.json")));
      await command(["ci", "--ignore-scripts", "--no-audit", "--no-fund"]);
      if (digest(await readFile(join(stage, "package-lock.json"))) !== lockHash) throw new Error("Frozen installation changed the proposed lockfile.");
      report.artifacts = [];
      for (let attempt = 1; attempt <= 2; attempt++) {
        const destination = join(prepared, attempt === 1 ? "tarballs" : "repeat");
        await mkdir(destination);
        for (const pkg of plan.packages) await rm(join(stage, pkg.directory, "dist"), { recursive: true, force: true });
        for (const pkg of plan.packages) {
          await command(["run", "build", "--workspace", pkg.name]);
          const [packed] = packSchema.parse(JSON.parse(await command(["pack", "--json", "--ignore-scripts", "--workspaces=false", "--pack-destination", destination], join(stage, pkg.directory))));
          inspectPack(pkg, packed);
          const sha256 = digest(await readFile(join(destination, packed.filename)));
          if (attempt === 1) report.artifacts.push({ name: pkg.name, version: pkg.version, filename: packed.filename, sha256, integrity: packed.integrity, files: packed.files });
          else if (report.artifacts.find(artifact => artifact.name === pkg.name)?.sha256 !== sha256) throw new Error(`Two clean build/pack cycles produced different bytes: ${pkg.name}.`);
        }
      }
      await rm(join(prepared, "repeat"), { recursive: true });
      report.status = "packed"; report.reproducibility = "two-clean-builds-identical";
      report.runtime = { node: process.version, npm: (await command(["--version"])).trim() };
    }
    await write(join(prepared, "release-report.json"), json(report));
    try { await lstat(output); throw new Error(`Output appeared during preparation: ${output}.`); } catch (error) { if (error.code !== "ENOENT") throw error; }
    await rename(prepared, output);
    return report;
  } finally {
    if (staging) await rm(staging, { recursive: true, force: true });
    await rm(lock, { recursive: true });
  }
}
