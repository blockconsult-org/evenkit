import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { readReleaseArtifacts } from "./artifacts.mjs";

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), "evenkit-release-bytes-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(join(directory, "tarballs"));
  const report = { status: "packed", version: "0.2.0", distribution: "internal", publicationPolicy: "disabled", reproducibility: "two-clean-builds-identical", artifacts: [] };
  for (const name of ["tokens", "ui", "auth-next"]) {
    const source = join(directory, name);
    await mkdir(join(source, "package"), { recursive: true });
    await writeFile(join(source, "package", "package.json"), JSON.stringify({ name: `@evenkit/${name}`, version: "0.2.0", private: true, license: "UNLICENSED" }));
    const filename = `evenkit-${name}-0.2.0.tgz`;
    execFileSync("tar", ["-czf", join(directory, "tarballs", filename), "-C", source, "package"]);
    const bytes = await readFile(join(directory, "tarballs", filename));
    report.artifacts.push({ name: `@evenkit/${name}`, version: "0.2.0", filename, sha256: createHash("sha256").update(bytes).digest("hex"), integrity: `sha512-${createHash("sha512").update(bytes).digest("base64")}`, files: [] });
  }
  const save = () => writeFile(join(directory, "release-report.json"), JSON.stringify(report));
  await save();
  return { directory, report, save };
}

test("release consumer input preserves exact bytes and rejects a modified artifact", async t => {
  const { directory } = await fixture(t);
  const release = await readReleaseArtifacts(directory, { destination: join(directory, "consumer-snapshot") });
  assert.equal(release.version, "0.2.0");
  const original = await readFile(release.artifacts.ui.path);
  await writeFile(join(directory, "tarballs", "evenkit-ui-0.2.0.tgz"), "changed after release preparation");
  assert.deepEqual(await readFile(release.artifacts.ui.path), original);
  await assert.rejects(readReleaseArtifacts(directory), /checksum mismatch/);
});

test("release consumer input rejects reported identity that differs from the packed manifests", async t => {
  const { directory, report, save } = await fixture(t);
  report.version = "9.9.9";
  for (const artifact of report.artifacts) artifact.version = report.version;
  await save();
  await assert.rejects(readReleaseArtifacts(directory), /manifest identity/);
});

test("release consumer input rejects incomplete identity, traversal and a planning-only report", async t => {
  const { directory, report, save } = await fixture(t);
  const original = structuredClone(report);
  report.artifacts[1] = report.artifacts[0];
  await save();
  await assert.rejects(readReleaseArtifacts(directory), /each package once/);
  report.artifacts = original.artifacts;
  report.artifacts[0].filename = "../outside.tgz";
  await save();
  await assert.rejects(readReleaseArtifacts(directory));
  report.artifacts[0].filename = "evenkit-tokens-0.2.0.tgz";
  report.status = "planned";
  await save();
  await assert.rejects(readReleaseArtifacts(directory));
});
