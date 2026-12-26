# Tested compatibility

This document separates the historical integration record from the expansion checkpoints dated 19 November 2026. Packages remain internal/private and `UNLICENSED` under the owner's decision that day. [The integration record](./admin-integration.md) lists the earlier accepted revisions, commands, bundle evidence and limits; [the expansion ledger](./expansion-plan.md) tracks current work and final gates.

## Historical integration evidence

Integrated admin-starter verification was completed on 26 October 2026. [The integration record](admin-integration.md) preserves that result.

The [17 November security refresh](./security-update.md) updated Next to 16.4.6 and passed all six verification commands listed below, including its full 490-test suite. That refresh did not rerun the 26 October auth-provider integration. The following table records those historical runs; its example counts and coverage are not the final expansion totals.

| Area | Environment exercised | Evidence |
| --- | --- | --- |
| Tooling | Node 24.22.3/npm 11.19.1 in the security refresh; Node 26.12.1/npm 11.20.0 originally; TypeScript 6.0.3 strict | Clean lockfile installation; combined builds, configured types and lint |
| React | React/React DOM 19.3.1 | Catalog, assembled admin and independently packed consumers |
| Generic Vite | Vite 8.3.5 | 116 copied catalog examples, packed Next/Vite consumers and independently installed/copied blocks |
| Next | Next 16.4.6 App Router and proxy | Runnable admin, packed server rendering, explicit server-only rejection and route journeys |
| Browser automation | Playwright 1.64.1; Chromium catalog/consumers; Chromium, Firefox and WebKit admin | Interaction, cancellation, retry, context isolation, focus, mobile drawer and downloaded content checks |
| Themes and widths | Eight themes, light/dark; assembled admin at 360/1440px | 576 admin route/theme/mode/width/engine combinations; catalog has additional RTL/intermediate-width matrices |
| Reporting | d3-shape 3.2.0/d3-path 3.1.0 | Keyboard chart inspection, semantic data tables, period filtering, cancellable downloads and series/surface contrast |
| Rich chat | react-markdown 10.1.0/remark-gfm 4.0.1 | Escaped HTML, safe URLs, code copying, attachment/source states and copied examples |
| Supabase | SSR 0.12.7/SDK 2.118.0; disposable local GoTrue v2.194.0 | Nine real provider/Next groups including cookies, eligibility, recovery email/PKCE/password update, sign-out and Chromium expiry cleanup |
| Block distribution | Local registry with 23 items/34 files | Schema/import closure, dry run/install/repeat, owned edits/upgrade recovery and independent consumer builds |

The declared Node minimum is 22.12.0; Node 24.22.3 and 26.12.1 were exercised in the runs above, but the minimum was not. TypeScript 6.0.3 matches the installed lint parser's supported range. The reconciled lockfile and [dependency record](./dependency-reconciliation.md) retain exact dependencies and licenses.

## Expansion delivery: 19 November 2026

The applied version is 0.2.1. The full integrated 0.2.0 checks were followed by scoped regression checks and fresh exact-artifact consumer verification for the final CSS-only RTL correction. The [release review](release-review-0.2.md) identifies source revisions and exact tarball hashes; the [design review](design-review.md) records the appearance audit.

| Area | Observed evidence | Remaining boundary |
| --- | --- | --- |
| Builds, types, lint and units | Package/app builds, configured types and lint passed; 201 unit cases passed in `.artifacts/design/final-verify-42.log` | The final CSS correction has separate package/catalog rebuild and scoped lint evidence in batch 44. |
| Copied examples | All 140 examples and 115 mappings passed in `final-examples-40.log` | No copied TypeScript example changed in the CSS correction. |
| Catalog Chromium | All 471 cases passed in `final-verify-42.log`; eight choice-control regressions passed again in batch 44 | Geometry and keyboard automation do not establish screen-reader speech or physical-device behavior. |
| Catalog Firefox/WebKit | 470 distinct cases passed per engine across full runs and verified repairs in batches 26–30; one Chromium-only CDP touch case skipped per engine | Later table changes passed 22 focused cases in batch 39; the final choice correction passed 16 cases in batch 44. No full macOS Firefox run is claimed. |
| Starter | 63 distinct cases passed across three engines in batches 42–43 | The host aggregate failed because macOS Firefox could not launch a profile. All 21 Firefox cases passed on Linux ARM. |
| Visual design | 140 entry overviews, 68 starter specimens, 27 localized specimens and 52 sampled interaction groups reviewed; all 140 entries passed 35,840 geometry configurations across initial and corrected runs | Screenshots sample themes/states. Cropped images and automated geometry are not a full visual cross-product. |
| Visual regression | Six reviewed Linux ARM scenarios passed in `visual-45.log`; the deliberately changed padding probe previously failed as expected | `.artifacts/visual-guard/proof.json` retains the negative check. These six scenarios do not cover every state. |
| Durable data/private uploads | Eleven unit checks and six real local-service groups passed; `.artifacts/durable-workspace/local-provider.json` records authorization, revisions, bytes, cancellation, cleanup and browser reload | Disposable local Supabase evidence does not establish hosted deployment, production migration or malware scanning. |
| Internal packages and registry | 0.2.1 passed two identical clean builds, private tarball review, exact-byte Vite/Next consumer builds/types/browser/boundary checks and all 23 block installs per consumer | Reports and tarballs remain local. Nothing was published. |
| Hosted CI | Workflows include copied examples, packed consumers, catalog compatibility and reviewed visual checks; local workflow validation passed | Hosted workflow execution has not been performed as part of this expansion. |

Unqualified log filenames above are under `.artifacts/design/`; older engine logs are linked from the expansion ledger. The final choice-control patch preserves native submission, validation, keyboard selection and reset. Physical devices, installed Safari, OS one-time-code autofill and manual assistive-technology checks remain unperformed.

## Adoption boundaries

Import token CSS before UI CSS. Consumers need no Tailwind. Set theme/mode attributes on the document root so body-mounted dialog/select/tooltip portals inherit them. Nested theme scopes are outside the supported setup. React remains a peer and interactive emitted UI preserves `"use client"`.

Custom brands now require six `chart-series-1` through `chart-series-6` values in each mode. Spread a built-in mode before overriding, or supply every validated semantic token. The addition preserves neutral surfaces. Chart contrast validation concerns marks against neutral surfaces; use labels, markers/dashes/patterns and the data table to supplement color.

The UI and tokens have no Next, Supabase or server-only dependencies. The optional adapter has explicit `/server`, `/client`, `/paths` and `/policy` subpaths. Server pages verify identity and application-owned eligibility. Authentication uses confirmed-email UUID allowlisting and closed signup by default; the auth adapter itself does not create data or membership schemas. The optional [durable workspace](./durable-workspace.md) separately supplies a reviewed migration for workspace memberships, versioned records and private uploads. Hosted email, OAuth, magic links and MFA remain outside the auth adapter's bounded verification.

Editable blocks are application-owned source. Preserve cancellation signals and reject stale results after workspace, record, revision or permission changes. Cancellation cannot reverse a remote operation already committed. Tables use stable IDs and application-owned remote queries; authorization and backend pagination stay in the host. Admin navigation uses the existing container breakpoint and custom router links must preserve supplied navigation props/ref.

The ordinary demo routes keep business data, uploads, notification state and role changes in memory. Workspace changes abort pending requests; authentication transitions unmount the provider and release file URLs. Appearance preferences use browser storage by workspace. The opt-in `/records/durable` route requires configured server credentials, its migration, eligible accounts and memberships. Its server authorizes operations, applies revision checks and validates uploads; applications still own deployment, provisioning, cleanup scheduling, retention and their existing-data migration.

`LocaleProvider` supplies typed messages, formatting locale and direction independently. Explicit props win; native DOM direction inherits when neither a component nor a provider configures it. Host content and nonempty server errors remain application-owned. Function-valued dictionaries belong in a client wrapper for React Server Component applications. Date/time values keep canonical submission forms; numeric draft behavior is documented per field. [Localization](./localization.md) records the fallback and portal contracts.

Markdown rendering is opt-in per message and uses a fixed safe pipeline. Its dependencies currently share the chat module, so importing ChatPanel also brings that renderer graph. Unused chart/Markdown engines are absent from the independent Button-only Vite build. The catalog's workstream previews are lazy; all UI CSS is delivered together. Sizes and this tradeoff are recorded in the integration report.

## Verification gaps

Physical touch devices, installed Safari, screen readers, forced-color modes, older React/Node versions, other frameworks and production deployment were not tested. WebKit automation is engine coverage, not a physical iOS/Safari device claim. Packed-consumer browser journeys use Chromium; the historical admin matrix covers all three engines, and expanded catalog Firefox/WebKit evidence is recorded separately above. No full WCAG-conformance claim is made.

The historical auth-provider check did not exercise external email delivery, hosted configuration, bot/rate limits, OAuth/magic links/MFA, production entitlements, expiry-timed token refresh or an injected sign-out outage. Cookie issuance/SSR reads, successful local sign-out and expiry recovery were exercised. The newer durable-workspace verifier has its separate data/storage scope. Disposable provider resources and temporary credentials were removed after those runs. Existing applications and production schemas were not modified.

Before adopting or upgrading, run `npm run verify`, `npm run verify:examples`, `npm run verify:packages`, `node scripts/verify-packages.mjs --registry`, `node scripts/verify-website-blocks.mjs` and `npm run verify:bundle`. Build packages before independent consumer checks; registered sources must match committed Git blobs. The local-provider script and setup are documented in [the auth adapter guide](./auth-adapter.md).

For a prepared internal release, use `node scripts/verify-packages.mjs --release-dir .artifacts/releases/<candidate>` to verify those exact tarballs. Combine `--registry` only after applying and committing the matching manifest, lockfile and registry proposals. Keep its separate release-consumer report with the candidate. [Release preparation](./release-preparation.md) describes that sequence; [verification](./verification.md) describes the catalog compatibility and visual configurations.
