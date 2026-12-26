import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { z } from "zod";

const execute = promisify(execFile);
const manifestSchema = z.object({ name: z.string(), version: z.string(), private: z.literal(true), license: z.literal("UNLICENSED"), publishConfig: z.never().optional() });
const artifactSchema = z.object({
  name: z.enum(["@evenkit/tokens", "@evenkit/ui", "@evenkit/auth-next"]),
  version: z.string().min(1),
  filename: z.string().regex(/^[a-z0-9][a-z0-9._-]*\.tgz$/),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  integrity: z.string().startsWith("sha512-"),
  files: z.array(z.object({ path: z.string().min(1), size: z.number().nonnegative() })),
});
const reportSchema = z.object({
  status: z.literal("packed"),
  version: z.string().min(1),
  distribution: z.literal("internal"),
  publicationPolicy: z.literal("disabled"),
  reproducibility: z.literal("two-clean-builds-identical"),
  artifacts: z.array(artifactSchema).length(3),
}).superRefine((report, context) => {
  if (new Set(report.artifacts.map(item => item.name)).size !== 3 || report.artifacts.some(item => item.version !== report.version)) {
    context.addIssue({ code: "custom", message: "A release must contain each package once at the same version." });
  }
});

/** Verify immutable release bytes before passing their paths to independent consumers. */
export async function readReleaseArtifacts(directory, { destination } = {}) {
  directory = resolve(directory);
  const reportPath = join(directory, "release-report.json");
  const reportBytes = await readFile(reportPath);
  const report = reportSchema.parse(JSON.parse(reportBytes.toString("utf8")));
  if (destination) await mkdir(destination);
  const artifacts = {};
  for (const item of report.artifacts) {
    const path = join(directory, "tarballs", item.filename);
    if (!(await lstat(path)).isFile()) throw new Error(`Release artifact must be a regular file: ${item.filename}.`);
    const bytes = await readFile(path);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const integrity = `sha512-${createHash("sha512").update(bytes).digest("base64")}`;
    if (sha256 !== item.sha256 || integrity !== item.integrity) throw new Error(`Release artifact checksum mismatch: ${item.filename}.`);
    const verifiedPath = destination ? join(destination, item.filename) : path;
    if (destination) await writeFile(verifiedPath, bytes, { flag: "wx" });
    const { stdout } = await execute("tar", ["-xzOf", verifiedPath, "package/package.json"], { encoding: "utf8", timeout: 30_000, maxBuffer: 256 * 1024 });
    const manifest = manifestSchema.parse(JSON.parse(stdout));
    if (manifest.name !== item.name || manifest.version !== item.version) throw new Error(`Packed manifest identity does not match the release report: ${item.filename}.`);
    artifacts[item.name.slice("@evenkit/".length)] = { path: verifiedPath, item };
  }
  return { reportPath, reportSha256: createHash("sha256").update(reportBytes).digest("hex"), version: report.version, artifacts };
}
