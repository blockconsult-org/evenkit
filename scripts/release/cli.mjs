import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { json, packageIdentity, planRelease, registryStatus } from "./plan.mjs";
import { prepareRelease } from "./prepare.mjs";

try {
  const { values } = parseArgs({ options: {
    root: { type: "string", default: process.cwd() },
    plan: { type: "string", default: "releases/next.json" },
    output: { type: "string" }, pack: { type: "boolean", default: false },
    "check-registry": { type: "boolean", default: false },
  } });
  if (values.pack && !values.output) throw new Error("--pack requires a new --output directory.");
  const root = resolve(values.root);
  const plan = await planRelease(root, JSON.parse(await readFile(resolve(root, values.plan), "utf8")));
  const registryCheck = values["check-registry"] ? { checkedAt: new Date().toISOString(), packages: await registryStatus(plan) } : undefined;
  const result = values.output
    ? await prepareRelease({ root, plan, output: resolve(root, values.output), pack: values.pack, registryCheck, progress: message => process.stderr.write(message + "\n") })
    : { status: "planned", publication: "not-performed", distribution: plan.config.distribution, publicationPolicy: plan.publicationPolicy, version: plan.config.version, packages: plan.packages.map(packageIdentity), blockers: plan.blockers, changedPaths: plan.proposals.map(proposal => proposal.path), registryCheck };
  process.stdout.write(json(result));
} catch (error) {
  process.stderr.write(`Release preparation failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
