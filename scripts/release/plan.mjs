import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join, posix } from "node:path";
import { isDeepStrictEqual } from "node:util";
import semver from "semver";
import { z } from "zod";
import { validateMetadata } from "../registry/catalog.mjs";

const fields = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"];
const relativePath = z.string().min(1).refine(value => !value.includes("\\") && !value.startsWith("/") && posix.normalize(value) === value && value !== ".." && !value.startsWith("../"), "Use a normalized project-relative path.");
const releaseSchema = z.object({
  schemaVersion: z.literal(1),
  version: z.string().refine(value => semver.valid(value) === value && !value.includes("+"), "Use a canonical version without build metadata."),
  distribution: z.enum(["internal", "public-candidate"]).default("public-candidate"),
  tag: z.string().regex(/^[a-z][a-z0-9-]*$/).refine(value => !semver.validRange(value), "Use a non-version distribution tag.").optional(),
  registry: z.literal("https://registry.npmjs.org").optional(),
  packages: z.array(relativePath).min(1),
  migration: relativePath,
  changes: z.array(z.object({ package: z.string().min(1), summary: z.array(z.string().min(1)).min(1) }).strict()).min(1),
}).strict().superRefine((config, context) => {
  if (config.distribution === "internal" ? config.tag !== undefined || config.registry !== undefined : !config.tag || !config.registry) {
    context.addIssue({ code: "custom", message: "Internal candidates omit registry and tag; public candidates require both." });
  }
});
const manifestSchema = z.object({ name: z.string().max(214).regex(/^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/), version: z.string().refine(value => Boolean(semver.valid(value))) }).passthrough();
export const digest = bytes => createHash("sha256").update(bytes).digest("hex");
export const json = value => JSON.stringify(value, null, 2) + "\n";
export const packageIdentity = ({ name, directory, from, version, filename }) => ({ name, directory, from, version, filename });

async function readJson(root, path) {
  const text = await readFile(join(root, path), "utf8");
  return { path, text, value: JSON.parse(text) };
}

function releaseRange(path, name, range, prior, next) {
  if (range !== prior && range !== `^${prior}` && range !== `~${prior}`) throw new Error(`Unsupported local dependency range ${path}: ${name} ${range}. Use an exact, caret or tilde range at the current version.`);
  return (range.startsWith("^") ? "^" : range.startsWith("~") ? "~" : "") + next;
}

async function registryProposals(root, manifests, selected, version) {
  let entries;
  try { entries = await readdir(join(root, "registry/metadata"), { withFileTypes: true }); }
  catch (error) { if (error.code === "ENOENT") return []; throw error; }
  const names = new Set(selected.map(file => file.manifest.name));
  const proposals = [];
  for (const entry of entries.filter(value => value.name.endsWith(".json")).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = `registry/metadata/${entry.name}`;
    if (!entry.isFile()) throw new Error(`Registry metadata must be a regular file: ${path}.`);
    const file = await readJson(root, path);
    const next = validateMetadata(file.value);
    let changed = false;
    for (const dependency of next.dependencies) {
      const source = manifests.find(value => value.manifest.name === dependency.name);
      if (!source && !dependency.name.startsWith("@evenkit/")) continue;
      if (!source || !semver.satisfies(source.manifest.version, dependency.range)) throw new Error(`Metadata dependency ${dependency.name}@${dependency.range} does not match the package source: ${path}.`);
      if (!names.has(dependency.name)) continue;
      dependency.range = releaseRange(path, dependency.name, dependency.range, source.manifest.version, version);
      changed = true;
    }
    if (changed) proposals.push({ path, beforeSha256: digest(file.text), content: json(next) });
  }
  return proposals;
}

export function dependencyOrder(packages) {
  const byName = new Map(packages.map(pkg => [pkg.manifest.name, pkg]));
  const visiting = new Set();
  const visited = new Set();
  const ordered = [];
  function visit(pkg) {
    const name = pkg.manifest.name;
    if (visiting.has(name)) throw new Error(`Local dependency cycle at ${name}.`);
    if (visited.has(name)) return;
    visiting.add(name);
    for (const field of fields) for (const dependency of Object.keys(pkg.manifest[field] ?? {})) {
      if (byName.has(dependency)) visit(byName.get(dependency));
    }
    visiting.delete(name); visited.add(name); ordered.push(pkg);
  }
  for (const pkg of packages) visit(pkg);
  return ordered;
}

export async function planRelease(root, candidate) {
  const config = releaseSchema.parse(candidate);
  if (new Set(config.packages).size !== config.packages.length) throw new Error("Release package paths must be unique.");
  const rootFile = await readJson(root, "package.json");
  const rootManifest = manifestSchema.parse(rootFile.value);
  if (rootManifest.private !== true) throw new Error("The workspace root must remain private.");
  if (!semver.gt(config.version, rootManifest.version)) throw new Error(`Candidate ${config.version} must exceed root version ${rootManifest.version}.`);
  const workspacePatterns = z.array(z.string().regex(/^[a-z0-9-]+\/\*$/)).parse(rootManifest.workspaces);
  const manifests = [{ ...rootFile, manifest: rootManifest, directory: "" }];
  for (const pattern of workspacePatterns) {
    const directory = pattern.slice(0, -2);
    for (const entry of (await readdir(join(root, directory), { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory()) continue;
      const path = `${directory}/${entry.name}/package.json`;
      const file = await readJson(root, path);
      manifests.push({ ...file, manifest: manifestSchema.parse(file.value), directory: `${directory}/${entry.name}` });
    }
  }
  if (new Set(manifests.map(file => file.manifest.name)).size !== manifests.length) throw new Error("Workspace package names must be unique.");
  const selected = config.packages.map(directory => {
    const file = manifests.find(item => item.directory === directory);
    if (!file) throw new Error(`Release package is not a workspace: ${directory}.`);
    if (!semver.gt(config.version, file.manifest.version)) throw new Error(`Candidate ${config.version} must exceed ${file.manifest.name}@${file.manifest.version}.`);
    if (typeof file.manifest.scripts?.build !== "string") throw new Error(`Missing build script: ${file.manifest.name}.`);
    return file;
  });
  const names = new Set(selected.map(file => file.manifest.name));
  if (config.distribution === "internal") for (const file of [manifests[0], ...selected]) {
    if (file.manifest.private !== true || file.manifest.license !== "UNLICENSED" || file.manifest.publishConfig !== undefined) throw new Error(`Internal distribution requires private:true, license:UNLICENSED, and no publishConfig: ${file.path}.`);
  }
  if (config.changes.length !== names.size || new Set(config.changes.map(change => change.package)).size !== names.size || config.changes.some(change => !names.has(change.package))) throw new Error("Provide one changelog entry for every release package.");
  for (const pkg of selected) for (const field of fields) for (const name of Object.keys(pkg.manifest[field] ?? {})) {
    if (manifests.some(file => file.manifest.name === name) && !names.has(name)) throw new Error(`Include local dependency ${name} in this fixed-version release.`);
  }
  const lockFile = await readJson(root, "package-lock.json");
  if (lockFile.value.lockfileVersion !== 3 || !lockFile.value.packages) throw new Error("A version 3 workspace lockfile is required.");
  const lock = structuredClone(lockFile.value);
  const proposals = [];
  for (const file of manifests) {
    const next = structuredClone(file.manifest);
    if (file.directory === "" || names.has(next.name)) next.version = config.version;
    for (const field of fields) for (const [name, range] of Object.entries(next[field] ?? {})) {
      if (!names.has(name)) continue;
      const prior = selected.find(pkg => pkg.manifest.name === name).manifest.version;
      next[field][name] = releaseRange(file.path, name, range, prior, config.version);
    }
    const locked = lock.packages[file.directory];
    if (!locked || locked.version !== file.manifest.version) throw new Error(`Workspace lockfile is stale: ${file.path}.`);
    if (config.distribution === "internal" && (file.directory === "" || names.has(next.name)) && locked.license !== next.license) throw new Error(`Workspace lockfile has stale license: ${file.path}.`);
    for (const field of fields) if (!isDeepStrictEqual(locked[field] ?? {}, file.manifest[field] ?? {})) throw new Error(`Workspace lockfile has stale ${field}: ${file.path}.`);
    locked.version = next.version;
    for (const field of fields) if (next[field]) locked[field] = structuredClone(next[field]);
    proposals.push({ path: file.path, beforeSha256: digest(file.text), content: json(next) });
  }
  lock.version = config.version;
  proposals.push({ path: lockFile.path, beforeSha256: digest(lockFile.text), content: json(lock) });
  proposals.push(...await registryProposals(root, manifests, selected, config.version));
  const migration = await readFile(join(root, config.migration), "utf8");
  const packages = dependencyOrder(selected).map(file => ({
    name: file.manifest.name, directory: file.directory, from: file.manifest.version, version: config.version,
    filename: `${file.manifest.name.replace(/^@/, "").replace("/", "-")}-${config.version}.tgz`,
    manifest: JSON.parse(proposals.find(proposal => proposal.path === file.path).content),
  }));
  const internal = config.distribution === "internal";
  const publicationPolicy = internal ? "disabled" : "requires-owner-authorization";
  const blockers = internal
    ? ["The exact final source and tarballs must pass independent package-consumer and application verification before internal adoption."]
    : ["Owner licensing decision and inherited token redistribution permission are not recorded.", "Registry ownership, publishing credentials and release authorization have not been verified.", "A clean revision must pass the package-consumer and application verification gates before publication."];
  if (!internal) for (const pkg of packages) {
    if (pkg.manifest.private) blockers.push(`${pkg.name} is private.`);
    if (!pkg.manifest.license || pkg.manifest.license === "UNLICENSED") blockers.push(`${pkg.name} has no selected distribution license.`);
    if (!pkg.manifest.publishConfig) blockers.push(`${pkg.name} has no explicit publication registry/access/tag metadata.`);
  }
  const status = internal ? "Internal distribution selected. Packages remain private and UNLICENSED; publication is disabled." : `Local preparation only. Proposed distribution tag: \`${config.tag}\`.`;
  const notes = `# Evenkit ${config.version} candidate\n\nStatus: ${status} No packages have been published by this tool.\n\n${config.changes.map(change => `## ${change.package}\n\n${change.summary.map(line => `- ${line}`).join("\n")}`).join("\n\n")}\n\n## Migration\n\nSee [migration.md](migration.md) in this release directory.\n\n## ${internal ? "Internal adoption gates" : "Publication prerequisites"}\n\n${blockers.map(item => `- ${item}`).join("\n")}\n`;
  return { schemaVersion: 1, config, packages, proposals, migration, notes, blockers, publicationPolicy };
}

export async function registryStatus(plan, fetcher = fetch) {
  if (plan.config.distribution === "internal") return plan.packages.map(pkg => ({ name: pkg.name, status: "not-applicable", reason: "Internal distribution; publication is disabled." }));
  return Promise.all(plan.packages.map(async pkg => {
    const url = `${plan.config.registry}/${encodeURIComponent(pkg.name)}`;
    try {
      const response = await fetcher(url, { signal: AbortSignal.timeout(15_000), headers: { accept: "application/json" } });
      if (response.status === 404) return { name: pkg.name, status: "not-visible", ownership: "unverified" };
      if (!response.ok) return { name: pkg.name, status: "unknown", httpStatus: response.status, ownership: "unverified" };
      const body = await response.json();
      const versions = z.record(z.string(), z.unknown()).parse(body.versions);
      return { name: pkg.name, status: Object.hasOwn(versions, pkg.version) ? "version-exists" : "version-not-listed", ownership: "unverified" };
    } catch (error) { return { name: pkg.name, status: "unknown", message: error.message, ownership: "unverified" }; }
  }));
}
