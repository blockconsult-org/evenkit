import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { digest, json, planRelease, registryStatus } from "./plan.mjs";
import { prepareRelease, runCommand } from "./prepare.mjs";

async function put(root, path, content) { await mkdir(dirname(join(root, path)), { recursive: true }); await writeFile(join(root, path), typeof content === "string" ? content : json(content)); }

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), "evenkit-release-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = join(directory, "source");
  const manifests = {
    "": { name: "fixture", private: true, version: "0.1.0", workspaces: ["packages/*", "apps/*"] },
    "packages/tokens": { name: "@fixture/tokens", version: "0.1.0", private: true, license: "UNLICENSED", type: "module", scripts: { build: "node build.mjs", prepack: "node -e 'process.exit(91)'" }, files: ["dist", "PROVENANCE.md"], exports: { ".": { types: "./dist/index.d.ts", import: "./dist/index.js" } } },
    "packages/ui": { name: "@fixture/ui", version: "0.1.0", private: true, type: "module", scripts: { build: "node build.mjs" }, files: ["dist", "PROVENANCE.md"], dependencies: { "@fixture/tokens": "0.1.0" }, exports: { ".": { types: "./dist/index.d.ts", import: "./dist/index.js" } } },
    "apps/demo": { name: "demo", private: true, version: "0.1.0", dependencies: { "@fixture/tokens": "^0.1.0", "@fixture/ui": "~0.1.0" } },
  };
  for (const [path, manifest] of Object.entries(manifests)) await put(root, `${path ? path + "/" : ""}package.json`, manifest);
  const lock = { name: "fixture", version: "0.1.0", lockfileVersion: 3, packages: structuredClone(manifests) };
  for (const path of Object.keys(manifests).filter(Boolean)) lock.packages[`node_modules/${manifests[path].name}`] = { resolved: path, link: true };
  await put(root, "package-lock.json", lock);
  await put(root, "docs/migration.md", "# Candidate migration\n\nInstall matching token and UI versions.\n");
  await put(root, "packages/tokens/source.txt", "current-uncommitted-source");
  for (const name of ["tokens", "ui"]) {
    await put(root, `packages/${name}/PROVENANCE.md`, "Original fixture code.\n");
    await put(root, `packages/${name}/build.mjs`, `import { mkdir, readFile, writeFile } from 'node:fs/promises';\n${name === "ui" ? "await readFile('../tokens/dist/index.js');" : ""}\nawait mkdir('dist', { recursive: true });\nconst text = ${name === "tokens" ? "await readFile('source.txt', 'utf8')" : "'ui'"};\nawait writeFile('dist/index.js', 'export const value = ' + JSON.stringify(text) + ';\\n');\nawait writeFile('dist/index.d.ts', 'export declare const value: string;\\n');\n`);
  }
  const config = { schemaVersion: 1, version: "0.2.0", tag: "next", registry: "https://registry.npmjs.org", packages: ["packages/ui", "packages/tokens"], migration: "docs/migration.md", changes: [{ package: "@fixture/ui", summary: ["Add the control."] }, { package: "@fixture/tokens", summary: ["Add its tokens."] }] };
  return { root, directory, config, manifests, lock };
}

test("metadata dry run updates dependency ranges and lock entries without touching source or running commands", async t => {
  const { root, directory, config } = await fixture(t);
  const before = await readFile(join(root, "package-lock.json"), "utf8");
  const plan = await planRelease(root, config);
  assert.deepEqual(plan.packages.map(pkg => pkg.name), ["@fixture/tokens", "@fixture/ui"]);
  const app = JSON.parse(plan.proposals.find(item => item.path === "apps/demo/package.json").content);
  assert.equal(app.version, "0.1.0");
  assert.deepEqual(app.dependencies, { "@fixture/tokens": "^0.2.0", "@fixture/ui": "~0.2.0" });
  const lock = JSON.parse(plan.proposals.find(item => item.path === "package-lock.json").content);
  assert.equal(lock.packages["packages/ui"].dependencies["@fixture/tokens"], "0.2.0");
  assert.deepEqual(lock.packages["node_modules/@fixture/ui"], { resolved: "packages/ui", link: true });
  const output = join(directory, "dry-run");
  const report = await prepareRelease({ root, plan, output, run: () => assert.fail("Dry run executed a command") });
  assert.equal(report.status, "planned");
  assert.equal(report.publication, "not-performed");
  assert.equal(await readFile(join(root, "package-lock.json"), "utf8"), before);
  await assert.rejects(prepareRelease({ root, plan, output }), /already exists/);
  await assert.rejects(prepareRelease({ root, plan, output: join(root, "packages/tokens/candidate"), pack: true, run: () => assert.fail("Recursive snapshot reached install") }), /outside package source/);
});

test("planner rejects a stale lockfile, invalid versions, unsafe paths, and local dependency cycles", async t => {
  const { root, config, lock, manifests } = await fixture(t);
  await assert.rejects(planRelease(root, { ...config, version: "0.1.0" }), /must exceed/);
  await assert.rejects(planRelease(root, { ...config, migration: "../outside.md" }), /normalized project-relative/);
  lock.packages["packages/ui"].dependencies["@fixture/tokens"] = "0.0.9";
  await put(root, "package-lock.json", lock);
  await assert.rejects(planRelease(root, config), /stale dependencies/);
  lock.packages["packages/ui"].dependencies["@fixture/tokens"] = "0.1.0";
  manifests["packages/tokens"].dependencies = { "@fixture/ui": "0.1.0" };
  lock.packages["packages/tokens"].dependencies = { "@fixture/ui": "0.1.0" };
  await put(root, "packages/tokens/package.json", manifests["packages/tokens"]);
  await put(root, "package-lock.json", lock);
  await assert.rejects(planRelease(root, config), /dependency cycle/);
});

test("registry proposals preserve unrelated metadata and range style without changing source", async t => {
  const { root, directory, config } = await fixture(t);
  const path = "registry/metadata/fixture-block.json";
  const metadata = {
    $schema: "../schema/block-metadata.json", formatVersion: 1, name: "fixture-block", title: "Host block", description: "Preserve the existing block description.", inventoryIds: ["P06"], license: "UNLICENSED",
    dependencies: [{ name: "@fixture/ui", range: "^0.1.0", distribution: "private", license: "UNLICENSED" }, { name: "@fixture/tokens", range: "~0.1.0", distribution: "private", license: "UNLICENSED" }, { name: "react", range: "^19.0.0", distribution: "npm", license: "MIT" }],
    files: [{ path: "registry/blocks/fixture.tsx", target: "fixture.tsx" }],
  };
  await put(root, path, metadata);
  await put(root, "registry/blocks/fixture.tsx", "export const Fixture = () => null;\n");
  await put(root, "registry/metadata/external-only.json", { ...metadata, name: "external-only", dependencies: [metadata.dependencies[2]] });
  const before = await readFile(join(root, path), "utf8");
  const plan = await planRelease(root, config);
  assert.ok(!plan.proposals.some(value => value.path === "registry/metadata/external-only.json"));
  const proposal = plan.proposals.find(value => value.path === path);
  assert.equal(proposal.beforeSha256, digest(before));
  const expected = structuredClone(metadata);
  expected.dependencies[0].range = "^0.2.0";
  expected.dependencies[1].range = "~0.2.0";
  assert.deepEqual(JSON.parse(proposal.content), expected);
  const output = join(directory, "registry-plan");
  const report = await prepareRelease({ root, plan, output, run: () => assert.fail("Metadata preparation ran a command") });
  assert.equal(await readFile(join(root, path), "utf8"), before);
  assert.deepEqual(JSON.parse(await readFile(join(output, "proposals", path), "utf8")), expected);
  assert.equal(report.proposals.find(value => value.path === path).proposedSha256, digest(proposal.content));
  metadata.dependencies[0].range = "0.1.0";
  await put(root, path, metadata);
  assert.equal(JSON.parse((await planRelease(root, config)).proposals.find(value => value.path === path).content).dependencies[0].range, "0.2.0");
  metadata.dependencies[0].range = "0.0.9";
  await put(root, path, metadata);
  await assert.rejects(planRelease(root, config), /does not match the package source/);
  metadata.dependencies[0].range = ">=0.1.0 <1.0.0";
  await put(root, path, metadata);
  await assert.rejects(planRelease(root, config), /Unsupported local dependency range registry\/metadata/);
  metadata.dependencies[0] = { name: "@evenkit/missing", range: "0.1.0", distribution: "private", license: "UNLICENSED" };
  await put(root, path, metadata);
  await assert.rejects(planRelease(root, config), /does not match the package source/);
  await assert.rejects(prepareRelease({ root, plan, output: join(directory, "stale-registry"), pack: true, run: () => assert.fail("Stale registry metadata reached installation") }), /Source changed during release preparation: registry\/metadata/);
  assert.deepEqual((await readdir(directory)).sort(), ["registry-plan", "source"]);
});

// Fixtures have no external dependencies. Skip installation, but execute their real builds and npm pack.
const fixtureRun = (command, args, cwd) => args[0] === "ci" ? Promise.resolve("") : runCommand(command, args, cwd);

test("isolated preparation builds dependencies first, skips prepack, and compares real tarballs", async t => {
  const { root, directory, config } = await fixture(t);
  await put(root, "packages/tokens/dist/stale.js", "This must not be packed.");
  await put(root, "packages/tokens/.env.local", "PRIVATE_FIXTURE_VALUE=not-for-packaging");
  const plan = await planRelease(root, config);
  const output = join(directory, "packed");
  const report = await prepareRelease({ root, plan, output, pack: true, run: fixtureRun });
  assert.equal(report.status, "packed");
  assert.equal(report.reproducibility, "two-clean-builds-identical");
  assert.equal(report.artifacts.length, 2);
  assert.ok(report.sourceFiles.some(file => file.path === "packages/tokens/source.txt"));
  assert.ok(!report.sourceFiles.some(file => file.path.includes(".env")));
  assert.ok(report.artifacts.every(artifact => !artifact.files.some(file => file.path.endsWith("stale.js"))));
  assert.equal(JSON.parse(await readFile(join(root, "packages/ui/package.json"), "utf8")).version, "0.1.0");
  assert.deepEqual((await readdir(directory)).sort(), ["packed", "source"]);
});

test("failed build and missing packed exports propagate failure and remove partial output", async t => {
  const { root, directory, config } = await fixture(t);
  let plan = await planRelease(root, config);
  const output = join(directory, "failed");
  await assert.rejects(prepareRelease({ root, plan, output, pack: true, run: async (_command, args) => { if (args[0] === "run") throw new Error("fixture build failed"); return ""; } }), /fixture build failed/);
  assert.deepEqual(await readdir(directory), ["source"]);
  const build = await readFile(join(root, "packages/tokens/build.mjs"), "utf8");
  await put(root, "packages/tokens/build.mjs", build.replace("await writeFile('dist/index.d.ts', 'export declare const value: string;\\n');", ""));
  plan = await planRelease(root, config);
  await assert.rejects(prepareRelease({ root, plan, output, pack: true, run: fixtureRun }), /Missing or unsupported packed export/);
  assert.deepEqual(await readdir(directory), ["source"]);
});

test("non-reproducible output and changed manifest prevent a successful candidate", async t => {
  const { root, directory, config } = await fixture(t);
  const build = await readFile(join(root, "packages/tokens/build.mjs"), "utf8");
  await put(root, "packages/tokens/build.mjs", build.replace("await readFile('source.txt', 'utf8')", "String(Date.now())"));
  const plan = await planRelease(root, config);
  const output = join(directory, "failed");
  await assert.rejects(prepareRelease({ root, plan, output, pack: true, run: fixtureRun }), /different bytes/);
  assert.deepEqual(await readdir(directory), ["source"]);
  await put(root, "packages/tokens/package.json", { ...JSON.parse(plan.proposals.find(item => item.path === "packages/tokens/package.json").content), description: "Changed after planning" });
  await assert.rejects(prepareRelease({ root, plan, output, pack: true, run: () => assert.fail("Stale source reached install") }), /Source changed/);
  assert.deepEqual(await readdir(directory), ["source"]);
});

test("registry preflight distinguishes absent, existing, and unknown versions without assuming ownership", async t => {
  const { root, config } = await fixture(t);
  const plan = await planRelease(root, config);
  const absent = await registryStatus(plan, async () => new Response("{}", { status: 404 }));
  assert.ok(absent.every(pkg => pkg.status === "not-visible" && pkg.ownership === "unverified"));
  const existing = await registryStatus(plan, async () => new Response(json({ versions: { "0.2.0": {} } })));
  assert.ok(existing.every(pkg => pkg.status === "version-exists"));
  const unknown = await registryStatus(plan, async () => new Response("unavailable", { status: 503 }));
  assert.ok(unknown.every(pkg => pkg.status === "unknown"));
});

test("internal candidates retain private metadata in real packs and skip public registry requests", async t => {
  const { root, directory, config, manifests, lock } = await fixture(t);
  delete config.tag; delete config.registry; config.distribution = "internal";
  for (const path of ["", "packages/tokens", "packages/ui"]) {
    manifests[path].license = "UNLICENSED";
    lock.packages[path].license = "UNLICENSED";
    await put(root, `${path ? path + "/" : ""}package.json`, manifests[path]);
  }
  await put(root, "package-lock.json", lock);
  const plan = await planRelease(root, config);
  assert.equal(plan.publicationPolicy, "disabled");
  assert.ok(!plan.blockers.some(value => /licensing decision|Registry ownership/.test(value)));
  const status = await registryStatus(plan, () => assert.fail("Internal release queried a public registry"));
  assert.ok(status.every(pkg => pkg.status === "not-applicable"));
  const output = join(directory, "internal-packed");
  const report = await prepareRelease({ root, plan, output, pack: true, run: fixtureRun });
  assert.equal(report.distribution, "internal");
  assert.equal(report.publicationPolicy, "disabled");
  assert.equal(report.publication, "not-performed");
  assert.equal(report.reproducibility, "two-clean-builds-identical");
  for (const artifact of report.artifacts) {
    const packed = JSON.parse(await runCommand("tar", ["-xOf", join(output, "tarballs", artifact.filename), "package/package.json"], directory));
    assert.equal(packed.private, true);
    assert.equal(packed.license, "UNLICENSED");
    assert.equal(packed.publishConfig, undefined);
  }
  for (const change of [{ private: false }, { license: "MIT" }, { publishConfig: { access: "public" } }]) {
    await put(root, "packages/ui/package.json", { ...manifests["packages/ui"], ...change });
    await assert.rejects(planRelease(root, config), /Internal distribution requires/);
  }
  await put(root, "packages/ui/package.json", manifests["packages/ui"]);
  delete lock.packages["packages/ui"].license;
  await put(root, "package-lock.json", lock);
  await assert.rejects(planRelease(root, config), /stale license/);
  await assert.rejects(planRelease(root, { ...config, registry: "https://registry.npmjs.org", tag: "next" }), /Internal candidates omit registry and tag/);
});
