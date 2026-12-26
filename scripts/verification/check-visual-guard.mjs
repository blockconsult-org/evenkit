import { spawnSync } from "node:child_process";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const directory = resolve(".artifacts/visual-guard");
await mkdir(directory, { recursive: true });
const report = { status: "running", startedAt: new Date().toISOString(), checks: [] };

function testsIn(suite) {
  return [...(suite.specs ?? []).flatMap(spec => spec.tests ?? []), ...(suite.suites ?? []).flatMap(testsIn)];
}

try {
  for (const probe of [false, true]) {
    const name = probe ? "spacing-regression" : "unchanged";
    const reportPath = resolve(directory, `${name}.json`);
    const outputPath = resolve(directory, `${name}-results`);
    // A failed launch must not reuse evidence left by an earlier invocation.
    await rm(reportPath, { force: true });
    await rm(outputPath, { recursive: true, force: true });
    const started = performance.now();
    const result = spawnSync(process.execPath, [
      "node_modules/playwright/cli.js", "test", "-c", "playwright.visual.config.ts",
      "--grep", "button variants desktop dark", "--update-snapshots=none",
    ], {
      env: { ...process.env, EVENKIT_VISUAL_REGRESSION_PROBE: probe ? "1" : "0", EVENKIT_VISUAL_REPORT: reportPath, EVENKIT_VISUAL_OUTPUT: outputPath },
      encoding: "utf8", timeout: 180_000, maxBuffer: 16 * 1024 * 1024,
    });
    await writeFile(resolve(directory, `${name}.log`), `${result.stdout ?? ""}${result.stderr ?? ""}`);
    if (result.error) throw result.error;
    const output = JSON.parse(await readFile(reportPath, "utf8"));
    const tests = (output.suites ?? []).flatMap(testsIn);
    const results = tests.flatMap(test => test.results ?? []);
    if (tests.length !== 1 || results.length !== 1 || (output.errors ?? []).length) throw new Error(`${name}: expected one completed screenshot test without infrastructure errors.`);
    const test = results[0];
    if (!probe && (result.status !== 0 || test.status !== "passed")) throw new Error("The unchanged screenshot must pass before testing the guard.");
    if (probe) {
      const comparisonFailure = (test.errors ?? []).some(error => /toHaveScreenshot|Screenshot comparison failed/.test(error.message ?? ""));
      const diff = (test.attachments ?? []).find(attachment => attachment.name.endsWith("-diff.png") && attachment.path);
      if (result.status !== 1 || test.status !== "failed" || !comparisonFailure || !diff) throw new Error("The injected spacing regression must fail a screenshot comparison and produce a diff image.");
      if (!(await stat(diff.path)).size) throw new Error("The injected spacing regression must retain a nonempty diff image.");
      report.checks.push({ name, result: "expected screenshot failure", diff: diff.path, milliseconds: Math.round(performance.now() - started) });
    } else report.checks.push({ name, result: "passed", milliseconds: Math.round(performance.now() - started) });
  }
  report.status = "passed";
  console.log("Visual guard verified: unchanged rendering passes; injected spacing regression fails with a diff.");
} catch (error) {
  report.status = "failed";
  report.error = error instanceof Error ? error.message : String(error);
  console.error(report.error);
  process.exitCode = 1;
} finally {
  await writeFile(resolve(directory, "proof.json"), `${JSON.stringify(report, null, 2)}\n`);
}
