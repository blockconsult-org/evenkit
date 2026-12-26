# Preparing an Evenkit release

The local release tool prepares version changes, notes, and optional package tarballs. It never writes source manifests, creates Git tags, publishes packages, or explicitly inspects publishing credentials. Internal version 0.2.1 is applied and its artifacts are verified; see the [release review](release-review-0.2.md). `releases/0.2.1.json` archives the current configuration; `releases/0.2.0.json` retains the expansion configuration. `releases/next.json` still contains the last reviewed configuration: set a strictly higher version and new change notes there before preparing another candidate. On 2026-11-19, the owner chose “Keep packages internal and private.” The root and all three package manifests now declare `private: true` and `license: "UNLICENSED"`; no public distribution grant or publication configuration is selected.

## Inspect or prepare a candidate

After updating `releases/next.json` for the next version, run from the repository root with the locked development dependencies installed. Replace `<version>` in the example output paths:

```sh
node scripts/release/cli.mjs
node scripts/release/cli.mjs --output ".artifacts/releases/<version>-plan"
node --test scripts/release/*.test.mjs
```

The first command prints a metadata plan. The second creates a new review directory containing proposed manifests, lockfile and registry dependency metadata, release notes, migration notes, and hashes of the original files. These commands do no builds, installs, or registry calls. An existing output directory is refused. Keep the candidate config with the release record and add package-specific changes before calling it the final changelog.

For build and package evidence:

```sh
node scripts/release/cli.mjs --pack --output ".artifacts/releases/<version>-packed"
```

Package mode copies current package sources, including uncommitted files, into a temporary directory. It excludes generated output, dependencies, environment files, and npm configuration, and rejects source symlinks. It copies root TypeScript configuration and every proposed manifest, lockfile and registry metadata file. Version changes apply only inside that snapshot. A proposed source file changing after planning fails the run.

The snapshot uses `npm ci --ignore-scripts` with the proposed lockfile, then builds packages in local dependency order. npm still uses the caller's normal environment and user/global configuration for installation, including any configured registry authentication. Token output precedes UI; the auth adapter has no UI dependency. The command packs each package with lifecycle scripts disabled, checks every declared export, verifies provenance and declared notice directories, clears package `dist` output, and repeats the build and pack. Both tarball hashes must match. A failed command, missing export, or byte mismatch stops preparation and removes the temporary workspace; it cannot leave a successful output report.

The result includes exact filenames, package file lists, SHA-256 hashes, npm integrity values, Node/npm versions, executed commands, and copied-source hashes. A `packed` result proves those local checks. Independent consumer resolution, SSR/client boundaries, and browser behavior remain separate evidence. Internal reports record `distribution: "internal"`, `publicationPolicy: "disabled"`, and `publication: "not-performed"`. Public registry access is not an internal adoption prerequisite.

The manual `release-prepare.yml` workflow performs the same local preparation and uploads the resulting review directory. It has read-only repository permission and no publishing token or OIDC permission. It is not a new required PR gate: its risk is inconsistent candidate metadata or tarballs, which application tests do not exercise.

## Apply a reviewed version change

The proposal updates the root version, selected package versions, internal dependency ranges in every workspace, matching version 3 lockfile entries, and selected package dependency ranges in `registry/metadata/*.json`. It preserves exact, caret, or tilde range style. Registry metadata passes the existing schema and location checks, and every local requirement must match its current source package version before it changes. The planner refuses dependency cycles, a missing local release dependency, non-increasing versions, stale workspace lock entries, stale registry requirements, or unsupported local range syntax. Unrelated registry metadata, external dependency ranges, and dependency resolutions remain unchanged.

Use this order for the final internal release:

1. Finish feature and design work, then freeze the source used for the candidate.
2. Prepare the final pack for the selected version in a new output directory and review its tarballs, notes, and proposals.
3. Compare every original file with its `beforeSha256` in `release-report.json`, then apply the exact reviewed manifest, lockfile, and registry metadata files from `proposals/`. Stop and regenerate the candidate if any original hash differs. Applying these exact proposals makes the checkout match the metadata already used inside the packed snapshot.
4. Commit the reviewed release metadata with the completed registry source. The registry builder verifies source files against the committed revision; uncommitted registry edits cannot supply that evidence.
5. Run the exact-tarball consumer checks against that revision, including the matching registry, and retain their reports with the candidate.

Archive the candidate config and append the generated package notes to the release changelog, replacing the candidate status only when that version has been accepted for internal adoption. Copying files from a proposal is not test evidence. Once the workspace is at `0.2.1`, the planner correctly rejects preparing that same version again; further changes need a new candidate version.

After the final pack, verify those exact candidate tarballs in independent Vite and Next consumers:

```sh
node scripts/verify-packages.mjs --release-dir ".artifacts/releases/<candidate>"
```

Replace `<candidate>` with the generated candidate directory. This mode checks the tarballs against the release report's checksums and package identities before installing them. It writes separate evidence to `.artifacts/release-package-verification.json`; preserve that report with the candidate. After applying and committing the matching source versions and registry proposals, add `--registry` to exercise copied registry blocks with the same tarballs and write `.artifacts/release-registry-package-verification.json`. A registry still requiring `0.1.0` cannot verify consumers installed with `0.2.0`; applying only package manifests is insufficient.

The ordinary `npm run verify:packages` packs the current workspace's built output, then builds and checks independent consumers; it does not verify an existing candidate unless `--release-dir` is supplied. `npm run verify:examples` checks copied catalog examples. Run these with the application/registry gates listed in [compatibility.md](compatibility.md). The preparation workflow does not replace them. Use evidence from the exact final revision and final tarballs; changes beyond the exact reviewed proposals require a new package candidate.

## Recorded distribution decision

The owner selected internal distribution on **2026-11-19**: “Keep packages internal and private.” [license-options.json](../releases/license-options.json) records the decision and the exact applied metadata. Root, tokens, UI, and auth all remain `private: true` and `UNLICENSED`; matching lockfile license records are synchronized without changing dependency resolutions. There is no `publishConfig`, newly granted license text, or publication step.

The internal planner requires those manifest values and matching lockfile license metadata. It rejects public registry/tag settings and publishing configuration in an internal candidate. `--check-registry` returns `not-applicable` for each internal package without making a registry request. Package installation during `--pack` still needs access to the existing dependency sources; this is separate from publishing access.

Use the generated tarballs for local or approved internal consumers. Install matching tokens and UI versions together, with the optional auth adapter only where required. `private: true` prevents npm publication; it does not prevent `npm pack` or local tarball installation. [npm package metadata](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/)

Third-party licenses and notices retain their existing terms. The inherited Apple Minimal token contract remains internal source material; its provenance hash identifies the input and does not grant public redistribution rights. See [token provenance](../packages/tokens/PROVENANCE.md), [UI provenance](../packages/ui/PROVENANCE.md), and [auth provenance](../packages/auth-next/PROVENANCE.md).

MIT and Apache-2.0 remain unselected alternatives in the decision artifact. Any future public distribution requires a new owner decision, authority to redistribute inherited material, appropriate license and notice artifacts, verified registry access, and explicit publication authorization. That future path is outside this internal release. The 0.2 release review records completed local packaging and exact-artifact consumer evidence for this internal route.
