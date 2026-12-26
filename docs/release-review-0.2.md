# Internal 0.2 release review

Evenkit 0.2.1 is the current internal package version. It contains the 0.2.0 expansion and the final narrow-RTL choice-control correction. The owner selected private distribution on 19 November 2026. Tokens, UI and the optional auth adapter remain `private: true` and `UNLICENSED`. Nothing was published. The [archived configuration](../releases/0.2.1.json), [changelog](../CHANGELOG.md) and [migration guide](release-migration-0.2.md) describe this version.

## Delivered artifacts

The final candidate is retained locally in `.artifacts/releases/0.2.1-internal-final-44/`. Its package sources match product commit `929bde4`; all 30 reviewed version proposals were applied in `002ca4f`. A subsequent hash audit matched all 428 copied source files, allowing only those exact metadata proposals. Two clean build/pack cycles produced identical tarballs, with valid exports, types, provenance and notices. Extracted manifests confirmed private/UNLICENSED metadata and no `publishConfig`.

| Package | Tarball in `tarballs/` | SHA-256 | Files |
| --- | --- | --- | --- |
| `@evenkit/tokens` | `evenkit-tokens-0.2.1.tgz` | `1596b2f32ec410e8725093f9e4da3e3b320f4e98bdb73a74e78e15c8e42bc587` | 34 |
| `@evenkit/ui` | `evenkit-ui-0.2.1.tgz` | `ae6fa3c8547dc2df3e46d67debe37860900ca91178c5b23847e9cdb82ffde45d` | 976 |
| `@evenkit/auth-next` | `evenkit-auth-next-0.2.1.tgz` | `c61c615ba70cec9ead59ce406f3309626b0b31850d40066a7f172d03e5f7e011` | 22 |

From a consuming project, install matching token and UI tarballs together, substituting your checkout path:

```sh
npm install /path/to/evenkit/.artifacts/releases/0.2.1-internal-final-44/tarballs/evenkit-tokens-0.2.1.tgz /path/to/evenkit/.artifacts/releases/0.2.1-internal-final-44/tarballs/evenkit-ui-0.2.1.tgz
```

Add the auth tarball only for Next applications using the adapter. Keep the report, notes and tarballs together when transferring this internal release. Artifact directories are ignored by Git; the checked-in release record does not itself contain the binaries.

## Verification

The following command verified the exact recorded bytes against committed registry source `002ca4f`:

```sh
node scripts/verify-packages.mjs --release-dir .artifacts/releases/0.2.1-internal-final-44 --registry
```

Both independent Vite and Next consumers passed production builds, strict types, browser interactions, stylesheet delivery and public package-boundary checks. Next also passed the server-only boundary check. All 23 registry blocks passed dry run, installation and repeated-install checks in each consumer. Temporary consumer directories and owned servers were cleaned up. `consumer-verification.json` is retained inside the candidate; its original is `.artifacts/release-registry-package-verification.json`. The execution log is `.artifacts/design/final-consumers-45.log`.

| Gate | Observed result | Evidence |
| --- | --- | --- |
| Workspace checks | Lint, package/app builds, types, 201 unit cases and registry tests passed | `.artifacts/design/final-verify-42.log` |
| Catalog Chromium | All 471 cases passed | Same integrated log |
| Starter engines | All 63 distinct cases passed: Chromium/WebKit on macOS, Firefox on Linux ARM | Integrated log; `final-admin-firefox-43.log` |
| Copied examples | 140 examples and 115 inventory mappings passed | `final-examples-40.log` |
| Release and registry tools | 11 release and 34 registry cases passed after metadata application | `release-metadata-tests-44.log`, `registry-metadata-tests-44.log` |
| Website consumers and bundle | Independent Vite/Next website checks passed; bundle boundaries passed | `final-website-40.log`, `final-bundle-40.log` |
| Final RTL correction | 24 choice-control cases passed across Chromium, Firefox and WebKit; native form behavior retained | `choice-chromium-44.log`, `choice-linux-44.log` |
| Visual comparison | Six reviewed scenarios passed | `visual-45.log`; [design review](design-review.md) |

Paths in the table are under `.artifacts/design/` unless specified otherwise. The aggregate host command returned failure because 20 Firefox cases could not launch a macOS browser profile; those cases never reached application code. All 21 Firefox starter cases then passed in the prepared Linux environment. This is recorded as platform-specific evidence, not a clean all-macOS run. The integrated 0.2.0 run is followed by scoped checks for the CSS-only 0.2.1 fix, package/catalog rebuilds and the exact 0.2.1 consumer checks; the full suite was not repeated after that correction. Earlier full catalog Firefox/WebKit runs and targeted verification of later table changes are in the [expansion ledger](expansion-plan.md).

## Owner decision record

The owner chose **“Keep packages internal and private” on 2026-11-19**. [license-options.json](../releases/license-options.json) records the selection. The workspace and all three packages use `private: true` and `UNLICENSED`; no public redistribution grant, publishing configuration, tag or publication was created. Dependency licenses and existing provenance/attribution remain in force. Public registry ownership and publishing credentials are outside this path.

Local internal adoption evidence is complete. Hosted CI, manual screen-reader use, physical-device touch and OS one-time-code autofill remain unperformed. Disposable local Supabase checks passed, but do not establish a hosted deployment or production migration. Consuming applications still need their own product, authorization and deployment checks.

The 0.2.0 pack in `0.2.0-internal-final-40` and its consumer report remain historical evidence; 0.2.1 supersedes it after the RTL audit found a native-input overflow. The earlier `0.2.0-packed-01` and `0.2.0-internal-packed-02` packs are preliminary. Use the final-44 artifacts above. Further source changes require a new version and candidate; the planner correctly rejects preparing an already-applied version again.
