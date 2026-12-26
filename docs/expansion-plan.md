# Evenkit expansion delivery plan

Started 19 November 2026 on `codex/complete-kit-expansion`. The active goal covers all seven areas below, followed by a full design improvement pass across the existing kit and the additions. The user's latest instruction sets the sequence: build and verify the features first, then do the design pass. The selected design direction is to refine the existing Apple Minimal treatment. Completing one phase does not complete the goal. This file records planned scope and observed evidence; an unchecked row remains unfinished.

## Working baseline

The branch starts at `d6e47f0`. Existing controls, tokens, the catalog, editable blocks, the Next admin starter, and the optional Supabase authentication adapter remain the foundation. Read current exports and tests alongside [the inventory](component-inventory.md), whose historical baseline still describes some completed capabilities as missing.

Concurrent shape/radius work is present in token source, UI CSS, catalog preferences/previews, documentation, package verification, and theme tests. Preserve those edits. Re-read shared files before integration and use additive changes. A clean branch at creation does not mean later working-tree changes belong to this goal.

The parent agent owns shared exports, stylesheet assembly, catalog registration, inventory mappings, verification scripts, release files, and the final evidence record. Feature agents own separate modules, previews, focused tests, and feature guides. Assign explicit ownership before each phase. Do not run overlapping builds or browser servers that write the same outputs.

## Completion rule

A deliverable is complete only when its implementation and applicable checks are recorded in the evidence ledger. Each UI capability needs a public TypeScript contract, relevant loading/error/empty/recovery states, keyboard and focus behavior, a working catalog specimen, a complete copyable example, and a consumer guide. Use existing tokens and preserve all eight themes, light/dark appearance, responsive layouts, direction behavior, and reduced motion. Extend tokens deliberately when necessary.

The final audit must cover every row in the delivery checklist and every shared gate below. Local package readiness, registry acceptance, public publication, hosted CI, screen-reader testing, and physical-device testing are distinct outcomes. Do not infer one from another.

## Delivery phases

| Phase | Work | Dependencies and exit evidence |
| --- | --- | --- |
| 1 | Inline editing, repeatable fields, visual theme builder | Independent modules; agree labels and cancellation contracts before integration. Focused behavior checks, catalog registration, copied examples, documentation, and packed-consumer coverage must pass. |
| 2 | OTP/PIN, sliders, split button, shared localization | Reuse existing field, menu, and overlay primitives. Migrate first-wave labels into the shared API. Prove native form behavior, translation fallback, and RTL interaction. |
| 3 | Expanded rows, saved views, editable cells, virtualization | Reuse inline editing and localization. Retain existing table/remote-query semantics. Test combinations, cancellation, conflict recovery, and focus when rows leave the viewport. |
| 4 | Private storage, evaluated form integration, durable-data example | Integrate completed controls into a runnable starter flow. Define authorization and persistence boundaries before provider code. Verify against a disposable real service when available. |
| 5 | Package/release path and broader verification | Prepare packaging and compatibility checks as features land. Complete cross-engine catalog coverage, visual baselines, CI integration, release documents, and licensing/publication preparation. |
| 6 | Full design improvement pass across the completed kit | After feature implementation and verification, refine the existing Apple Minimal treatment across every catalog entry, shared component family, editable block, and admin route. Record before/after evidence, implement justified improvements, and recheck affected behavior. Complete D1–D6 below. |
| 7 | End-to-end audit and delivery | Run the required commands on the final integrated revision, review rendered output, resolve defects, and record external/manual outcomes. Keep the goal active while scoped work remains. |

Feature implementation and verification take priority. Use the existing design system while building; the full design improvement pass follows phases 1–5. Publication preparation and test infrastructure can proceed alongside earlier feature phases when ownership is independent. Verify each feature as it lands, then recheck behavior affected by the design pass.

## Design coverage checklist

After feature implementation and verification, create a coverage manifest from the completed catalog entry IDs, registered blocks, shared public component families, and admin routes. Include every newly built feature. A family-level review must not silently omit an individual specimen or route. A reviewed surface can remain unchanged when it already works; record that conclusion and its evidence.

| Done | ID | Coverage and design criteria | Required evidence |
| --- | --- | --- | --- |
| [x] | D1 | Every current and newly added catalog entry at desktop and mobile widths, in light and dark appearance. Review hierarchy, density, alignment, typography, spacing, content width, grouping, action prominence, empty/loading/error states, and long content. | Per-entry manifest with route/hash, viewport, mode, before capture, finding, applied change or reviewed-no-change result, and after capture. |
| [x] | D2 | All shared component families and editable blocks, including website sections, data/workflow pages, forms, chat, charts, settings, auth, and feedback. Prefer shared fixes when the same defect appears in multiple consumers. | Family/block coverage tied to concrete specimens and affected consumers; focused interaction checks for changed shared behavior. |
| [x] | D3 | Every admin route and route variant, including record details, auth/recovery/access/error screens and mobile navigation. Review complete flows as well as isolated pages. | Route manifest from current app code; desktop/mobile light/dark captures and navigation/form/overlay checks. |
| [x] | D4 | Representative examples from every component family across all eight themes, RTL, reduced motion, long translated labels and intermediate widths. Check both supported shapes after concurrent shape work is integrated. | Theme/direction/motion/width matrix with geometry, contrast/focus observations and screenshots. Do not claim a full cross-product when only representative cases ran. |
| [x] | D5 | Review and improve new inline editing, repeatable fields, theme tooling and all later additions against the completed shared design decisions. | New entry captures and behavior evidence, linked to E/B/T/P/L deliverables. |
| [x] | D6 | Final design audit: resolve recorded defects, compare before/after evidence, verify meaningful visual baselines and document remaining manual-device limits. | Completed coverage manifest and findings ledger on the integrated revision. |

Refine the existing Apple Minimal treatment using the established token and component contracts. Preserve focus visibility, touch targets, native semantics, error recovery and the user's existing interactions while improving presentation. Existing concurrent shape/radius edits remain separately attributed work; their presence is not evidence that this design pass has been performed.

## Delivery checklist

### 1. Everyday editing controls

| Done | ID | Deliverable and acceptance criteria | Planned evidence |
| --- | --- | --- | --- |
| [x] | E1 | Inline editing: display/edit/save/cancel, validation, pending and retry, preserved draft after failure, Escape cancellation, Enter submission outside IME composition, focus recovery, external value/revision changes, and stale completion rejection. | Public module and API guide; catalog journey for validation, failed/retried save, cancel, and context change; packed use. |
| [x] | E2 | Repeatable field groups: caller-owned stable row IDs and values, add/remove, minimum/maximum boundaries, per-row errors, first-field focus after insertion, predictable focus after deletion, and disabled/read-only/native form behavior. | Public module and guide; catalog form journey with removal, stable values/errors, boundary states, and submitted values. |
| [x] | E3 | OTP/PIN input: paste/autofill, grouped presentation, accessible naming, invalid feedback, keyboard editing, and correct single submitted value. | Public module, copyable example, focused browser journey, and provider-neutral guide. |
| [x] | E4 | Single and range sliders: min/max/step, keyboard adjustment, named handles, correct bounds and form values, numeric alternative, touch and RTL behavior. | Public modules, catalog specimens, browser interaction and submission checks. |
| [x] | E5 | Split button: separate primary/menu focus targets, related choices, busy/disabled behavior, menu dismissal and focus return, long/localized labels. | Public module, menu composition example, keyboard and async behavior checks. |

### 2. Richer tables

| Done | ID | Deliverable and acceptance criteria | Planned evidence |
| --- | --- | --- | --- |
| [x] | T1 | Expanded rows: stable controlled identity, accessible disclosure, nested content, loading/error/retry where details are remote, and focus recovery when collapsing or changing query. | Table extension, catalog example, regression journey retaining sorting/selection/pagination. |
| [x] | T2 | Saved views: named filters/sort/columns, create/update/rename/delete, schema validation/versioning, persisted storage example, restore failure handling, and workspace/permission scope. | Public contract and source example; reload round trip and malformed/stale/scope-isolation checks. |
| [x] | T3 | Cell editing: explicit edit/save/cancel, per-cell validation, batch policy where supported, server revision/conflict handling, draft preservation, cancellation, and keyboard/focus behavior. | Runnable table workflow; stale-response and conflict tests; independent consumer compilation. |
| [x] | T4 | Accessible virtualization: large-data rendering, stable row identity and total/position semantics, focused-row retention or deliberate recovery, keyboard reachability, variable detail-row handling, and documented assistive-technology limits. | Measured large-data example; navigation and expansion integration checks; screen-reader evidence. |
| [x] | T5 | Combined behavior: selection across pages/views, remote query ownership, hidden columns, editing and expanded/virtualized rows work together without leaking data across context changes. | One assembled catalog/starter flow and meaningful combination regressions. |

### 3. Visual brand/theme builder

| Done | ID | Deliverable and acceptance criteria | Planned evidence |
| --- | --- | --- | --- |
| [x] | B1 | Editable brand identity, light/dark semantic colors, typography and supported radii using the existing token schema; preserve valid drafts while invalid text is edited. | Builder module, catalog entry, validation and field-error checks. |
| [x] | B2 | Live component previews with theme/mode switching, scoped preview variables, readable validation UI, and correct overlay/portal ownership. Preserve concurrent shape support. | Rendered all-theme/light-dark and narrow/RTL evidence; preview isolation checks. |
| [x] | B3 | Contrast feedback naming foreground/background pairs, measured ratios and required thresholds, including chart/status/focus pairs already defined by `contrastChecks`. | Shared validator use; deliberately invalid colors and repaired configuration checks. |
| [x] | B4 | Export complete validated configuration and CSS, with copy/download feedback and useful filenames; imports, if offered, must validate unknown input and retain the previous usable draft on failure. | Exported JSON parses with `brandSchema`; exported CSS loads in an independent consumer; download/copy checks. |

### 4. Production integration examples

| Done | ID | Deliverable and acceptance criteria | Planned evidence |
| --- | --- | --- | --- |
| [x] | P1 | Authenticated private storage: prepare/upload/finalize, authorization on every operation, file type/size validation, durable ownership metadata, cancellation and orphan cleanup, retries/idempotency, and authorized downloads. | Runnable provider adapter/example and setup guide; unauthorized/cross-workspace rejection, failure recovery and real upload/download checks. |
| [x] | P2 | One evaluated form-state/validation integration: field registration, touched/dirty/errors, async submit, reset, server feedback, repeatable rows, and first-invalid focus. | Recorded dependency/API choice; complete copied example; successful submit and validation/retry/reset journeys. |
| [x] | P3 | Durable-data starter example: schema/setup, authenticated ownership, reload persistence, mutations with revision/conflict policy, loading/retry and environment validation. | Disposable service setup and cleanup evidence; create/edit/reload/context-isolation tests. |
| [x] | P4 | Integrate storage/forms/durable data with relevant starter pages and editable blocks; retain a credential-free demo and document the production setup path. | Starter routes, block metadata/provenance, independent installation, and documentation review. |

### 5. Consistent localization

| Done | ID | Deliverable and acceptance criteria | Planned evidence |
| --- | --- | --- | --- |
| [x] | L1 | Shared locale/direction/labels API with typed dictionaries, deliberate fallback/override precedence, formatting rules, SSR behavior, and portal propagation. | API guide, representative SSR and browser tests, copied consumer example. |
| [x] | L2 | Migrate hardcoded maintained control/composition labels, validation, empty/error/loading/status announcements, plural/count text, and accessible names. Keep product content host-owned. | Audited string inventory with disposition; representative translated and RTL catalog/starter journeys. |
| [x] | L3 | Migrate first-wave and later additions; document compatibility and per-component overrides. Include long labels and right-to-left layouts. | Migration guide, translated examples, responsive/focus evidence. |

### 6. Adoption and release path

| Done | ID | Deliverable and acceptance criteria | Planned evidence |
| --- | --- | --- | --- |
| [x] | R1 | Installable package artifacts with correct exports, types, peer/dependency ranges, CSS delivery, server/client boundaries, licenses and provenance. | Tarball contents review and independent Vite/Next installs/builds/SSR/browser checks. |
| [x] | R2 | Versioning, changelog and release automation with dependency ordering, reproducible build/pack checks, release notes and migration documentation. | Local release dry run; workflow validation and tested failure propagation. |
| [x] | R3 | Owner selected internal/private packages on 19 November 2026. All three package manifests and the workspace are private and `UNLICENSED`; release policy and provenance reflect that choice. | Seven release tests and actual tarball metadata checks passed. See `docs/release-review-0.2.md`. |
| [x] | R4 | Deliver the selected internal distribution path with exact names, versions, reproducible artifacts, installation instructions and independent consumers. Public publication is disabled by the owner's choice. | Exact 0.2.1 tarballs passed independent Vite/Next builds, types, browser interactions and all 23 registry block installs per consumer; see the release review. |

### 7. Broader verification

| Done | ID | Deliverable and acceptance criteria | Planned evidence |
| --- | --- | --- | --- |
| [x] | V1 | Catalog Firefox/WebKit coverage alongside Chromium; diagnose engine/platform differences without weakening useful assertions. | All configured catalog engine runs against the integrated build. |
| [x] | V2 | Meaningful visual regression checks for shared controls and new flows, with deterministic data/fonts/motion and reviewed baselines across appearance/layout states. | Baseline images, a deliberate-regression failure check, approved changes and passing comparison run. |
| [ ] | V3 | Screen-reader and physical-device verification where available: record device, OS, browser, assistive technology, task, result and date; exercise virtualized/editing/form/overlay flows. | Actual manual observations. Automated ARIA checks, emulated viewports and WebKit do not substitute for these observations. |
| [ ] | V4 | CI enforcement of copied-example and packed-consumer checks, with necessary browser dependencies, useful failure artifacts and measured runtime. | Workflow and hosted run showing checks execute and report failures. Scope each addition to the failure risk it catches. |
| [x] | V5 | Final integrated review: full goal requirements, existing regressions, bundle changes, documentation/current inventory, release readiness, and unresolved external prerequisites. | Completed evidence ledger and requirement-by-requirement audit on a named revision. |

## First-wave contracts

Inline editing should separate the committed value from its draft and identify the record/revision being edited. A save receives an abort signal; cancellation and context changes invalidate completion even if a transport ignores the signal. The host owns durable writes and conflict policy. Avoid nested forms in table or settings consumers, and keep IME composition from submitting prematurely.

Repeatable groups should use caller-provided IDs rather than array indexes. Adding or removing a row should move focus only for that user action, not on every controlled rerender. The host owns values and validation; row errors must follow their IDs when rows are removed or reordered. Removed rows must not leave stale native form values.

The theme builder should reuse `brandSchema`, `contrastChecks`, `contrastRatio`, and `createBrandCss`. Preview data must not replace document-level catalog preferences. Keep controls for fixing invalid colors readable, and ensure any preview portals inherit the preview scope. Current token source includes concurrent shape exports; integrate with their final contract instead of overwriting it.

New visible strings should have overridable labels from the first version so the later localization API can adopt them without a second incompatible public API. Preserve plain CSS and optional provider/framework boundaries.

## Shared verification gates

- [x] Build changed packages and apps with their configured scripts; run the configured TypeScript checks and applicable lint.
- [x] Run focused behavioral tests that catch a concrete failure for each feature. Record commands and results; do not duplicate the same risk across test layers without a reason.
- [x] Compile every new catalog example with `npm run verify:examples`; update the expected inventory mappings deliberately while retaining all existing IDs and uniqueness checks.
- [x] Verify changed public package boundaries in independent Vite and Next consumers using `npm run verify:packages`. Add new capabilities to the exercised fixtures rather than relying on old Button-only smoke coverage.
- [x] Verify copied blocks through `node scripts/verify-packages.mjs --registry`, applicable registry tests, and `node scripts/verify-website-blocks.mjs` when affected. Registered source hashes must match the intended committed content.
- [x] Review rendered examples at 360/768/1024/1440px, in light/dark and all eight themes. Include RTL, long labels, reduced motion and overflow/focus checks appropriate to each pattern.
- [x] Run `npm run verify`, `npm run verify:examples`, `npm run verify:packages`, `node scripts/verify-packages.mjs --registry`, `node scripts/verify-website-blocks.mjs`, and `npm run verify:bundle` on the final integrated revision. Record failures and fixes rather than replacing failed evidence.
- [x] Update public guides, catalog/LLM documentation, inventory status, compatibility limits, release notes, and session handoff to match delivered behavior.
- [x] Review the final diff, commit logical verified units, and run the completion audit against the full original objective.

CI now includes copied-example and packed-consumer steps, a critical Firefox/WebKit matrix, and a pinned Linux ARM visual job with a deliberate-regression check. Local workflow validation passes; hosted execution remains unverified. The added checks cover copied source, package boundaries, engine behavior, and visual changes. Final timings and evidence must come from the integrated revision.

Final gates reuse the integrated 0.2.0 evidence plus scoped checks for the CSS-only 0.2.1 patch. Exact-artifact `--release-dir ... --registry` mode exercises the package-consumer checks and registry installation together; it does not repack the working tree. The failed macOS Firefox launch and successful Linux follow-up remain visible in the ledger. No hosted or manual observation is inferred from these local gates.

## Evidence ledger

Historical rows retain the work pending at that checkpoint; later rows supersede those statuses. Use one row per verified deliverable or meaningful verification batch. Replace `Not run` only with observed results. Record a revision or source-state reference and the relevant artifact path. Leave failures visible with their follow-up result.

| Date | Deliverable IDs | Source state | Command or observation | Result | Evidence and remaining limits |
| --- | --- | --- | --- | --- | --- |
| 2026-11-19 | Planning | `d6e47f0` plus concurrent working-tree edits | Read exports, token schema, table contract, package scripts and CI | Plan created | No implementation or runtime verification claimed by this row. |
| 2026-11-19 | E1, E2 | First control implementation before localization migration | UI/catalog builds; focused Chromium journeys | 10 passed | `.artifacts/expansion/first-controls-browser-03.log`; six inline and four repeatable tests. Later localization/reset changes require their own rerun. |
| 2026-11-19 | E3–E5 | OTP reset fix and scoped slider result assertions | Focused Chromium journeys | 9 passed | `.artifacts/expansion/remaining-controls-browser-05.log`; OTP reset microtask raced delegated React cancellation, fixed with deferred task and retained regression. |
| 2026-11-19 | B1–B4 | Theme builder integrated | Four Chromium journeys, including all eight palettes/both modes, isolation, imports and exports | 4 passed | `.artifacts/expansion/theme-builder-browser-06.log`; earlier failures were short-hex expectation conversion and a stale-copy test changing metadata that did not change CSS bytes. Assertions now compare the intended state. |
| 2026-11-19 | R1, E1–E5, B4 | First-wave packed dist before localization/table additions | `npm run verify:packages` | Passed | `.artifacts/expansion/packages-01.log`; independent Vite/Next production builds, strict types, hydration, six new control/theme interactions and server-only boundary. Later additions need a new packed check. |
| 2026-11-19 | P2 | Optional React Hook Form/Zod integration | Three Chromium journeys | 3 passed | `.artifacts/expansion/form-integration-browser-08.log`; covers row identity, dirty/reset baseline, validation, server recovery, duplicate submits, malformed responses, cancellation and focus. Separate Cancel/Reset identities prevent click default-action reset after cancellation. Packed integration verification is pending. |
| 2026-11-19 | L1, T1–T4 | Localization and table modules exported | UI package build | Passed | `.artifacts/expansion/ui-build-09.log`; catalog workflows, broad label migration and table behavior evidence remain pending. |
| 2026-11-19 | P2, R1 | Form integration packed in independent consumers | `npm run verify:packages` | Vite and Next passed | `.artifacts/expansion/packages-10.log`; Next required an extensionless local fixture import. Table additions and later localization need a new packed run. |
| 2026-11-19 | P1, P3, P4 | Disposable local Supabase and production admin build | Boundary tests and real service/browser verifier | 11 unit checks and six integration groups passed | `.artifacts/durable-workspace/local-provider.json`; actual upload/download bytes, reload persistence, CAS conflicts, preserved conflict draft, isolation and cleanup. Failed earlier assertion retained separately. Owned service containers, data and temporary credentials removed; shared verification VM retained. |
| 2026-11-19 | E1–E5, T1–T5, L1–L3 | Immutable catalog snapshot 18 | 57 Chromium tests across controls, tables, navigation, documents and translated journeys | 57 passed | `.artifacts/expansion/localized-browser-18.log`; includes native reset cancellation, retained drafts, table views/conflicts/virtualization, media recovery and language changes. Remaining composition migrations still pending. |
| 2026-11-19 | V1 | Immutable catalog snapshot 18, Linux ARM | Focused dialog Firefox/WebKit checks | Six passed | `.artifacts/verification/compat-dialog-18.log`; actual scrollable dialog container now reveals the full focused control in short windows. Full integrated engine run still pending. |
| 2026-11-19 | V2 | Preliminary Linux ARM visual snapshots | Six comparisons and deliberate padding regression | Passed comparison; regression correctly failed | `.artifacts/visual-guard/proof.json`; baselines reviewed. Rerun after final source and design improvements. |
| 2026-11-19 | R2 | Preliminary 0.2.0 source snapshot | Release prepare with two clean build/pack cycles | Reproducible tarballs passed | `.artifacts/releases/0.2.0-packed-01/release-report.json`; exports/provenance checked. Preliminary packaging before the internal distribution decision. |
| 2026-11-19 | L1–L3, R1 | Immutable catalog snapshot 21 | Translated auth, chat, composition, media, reporting and theme journeys; sidebar regression; copied examples and packed consumers | 49/51 initial browser checks passed; reporting correction passed both cases; 13 sidebar checks, 140 copied examples/115 mappings and independent Vite/Next consumers passed | `.artifacts/expansion/localized-browser-21.log`, `localized-reporting-21b.log`, `sidebar-browser-21.log`, `examples-21.log`, `packages-21.log`. Initial failures were ambiguous fixture locators; help correction is included in the next batch. Packed checks now exercise table editing and saved-view reloads. |
| 2026-11-19 | R2, R3, R4 | Preliminary internal 0.2.0 snapshot, 404 source files | Two clean build/pack cycles; extracted all three tarball manifests; seven release tests | Reproducible internal tarballs passed | `.artifacts/releases/0.2.0-internal-packed-02/release-report.json`; all manifests are private and `UNLICENSED`, without `publishConfig`. Publication disabled and not performed. Final source/consumer evidence remains pending. |
| 2026-11-19 | L2, L3 | Immutable catalog snapshot 23 | Package/catalog builds and 55 Chromium journeys across AI/security, search/help, website, chat, boards, CSV, scheduling, image editing and command navigation | Builds passed; 54/55 browser checks passed | `.artifacts/expansion/localized-browser-23.log`. The remaining test selected both a fixture output and the search status; it now scopes the intended results component. Deferred-focus recovery and new document/shell journeys are running against snapshot 24. |
| 2026-11-19 | E1–E5, T1–T5, B1–B4, P2, L1–L3 | Catalog snapshots 24–27; feature commits through `51ef3db` | Focused translated journeys, full Chromium, package/app builds, lint, types, unit and copied-source checks | All 471 distinct Chromium cases passed across full 26 and focused 26b; 19 tooltip/document/header checks passed 27 | `.artifacts/expansion/full-browser-26.log` records four harness failures; `browser-26b.log` records their corrected run. The icon SSR fixture now uses one production React environment, lazy-chunk checks match exact filenames, and language buttons are scoped to their fixture. `tooltip-browser-27.log` verifies the fixed-origin 1px tooltip tolerance. |
| 2026-11-19 | L1–L3, V5 | Integrated feature source 25–26 | Full workspace lint/types/units; copied examples and bundle check | Lint and types passed; all 198 distinct unit cases passed across full 26 and isolated follow-up; 140 entries/115 example mappings passed | `unit-26.log` retains one load-sensitive 1s LLM watcher timeout; the same four tests passed in `llms-unit-26b.log`. No watcher behavior or timeout was changed. `examples-25.log` and `bundle-25.log` passed; initial gzip 277,579 bytes, catalog gzip 424,056 bytes and 12 deferred preview chunks. |
| 2026-11-19 | P4, L2, R1 | Committed registry source `7f2d160` | Registry tests, independent copied blocks and packed Vite/Next consumers | 34 registry checks and both consumers passed | `.artifacts/expansion/registry-tests-27.log`, `registry-packages-27b.log`; the preceding run caught a copied Next import-resolution failure, repaired by restoring the extensionless record-workflow import. Website consumers also passed in `website-blocks-25.log`. |
| 2026-11-19 | V1 | Linux ARM Firefox full 26 and focused 27 | Full catalog plus focused verification of eight failures | 470 distinct cases passed; one Chromium-only native-touch check skipped | `.artifacts/verification/full-firefox-26.log` and focused 27 report. Fixes cover tooltip subpixel movement, numeric geometry serialization and ClipboardEvent test construction. WebKit results and repairs are recorded below. |
| 2026-11-19 | P4, V1 | Production admin build 26 | Chromium and WebKit admin journeys | 42 passed | `.artifacts/expansion/admin-browser-26.log`; Linux Firefox subsequently passed all 21 cases in admin-firefox-28.log. |
| 2026-11-19 | R2–R4 | Release tooling 28 | Release planning, exact-tarball reader and failure tests | 11 passed | `.artifacts/expansion/release-tests-28.log`; validates byte hashes and actual package identities, private metadata, matching registry proposals and failure propagation. Final 0.2.0 artifacts follow the design pass. |
| 2026-11-19 | L2 | `41524b4` | Foundation message overrides, SSR and public type exports | Five focused foundation tests, UI lint and workspace types passed | `.artifacts/expansion/` batch 28; Tag removal and AvatarGroup overflow now use the shared label contract. |
| 2026-11-19 | V1, T4 | Full Linux WebKit 27; focused 28–30; fixes through `7c173a1` | Full catalog followed by checks of every failed case | 470 distinct cases passed; one Chromium-only native-touch check skipped | Initial 27 had 447 passes and 23 failures. `webkit-focus-28-report.json`, `webkit-navigation-29-report.json` (139 passed) and `table-30-report.json` verify repairs. The table trace identified scroll clamping during spacer replacement; `12418e7` preserves scroll and reveals the measured target. Chromium also passed the strengthened virtual-row journey. |
| 2026-11-19 | P4, V1 | Admin build 26; Linux Firefox 28 | All admin Firefox journeys | 21 passed | `.artifacts/verification/admin-firefox-28.log`; complements 42 Chromium/WebKit checks from batch 26. |
| 2026-11-19 | V2 | Catalog snapshot 30, pinned Linux ARM | Six visual comparisons, reviewed label change and deliberate-regression guard | Five initial comparisons passed; the updated theme-label baseline passed its focused comparison; guard detected the injected change | `.artifacts/verification/visual-30-report.json`, `visual-30b-report.json`, `.artifacts/visual-guard/proof.json`. Expected and actual theme images were inspected; readable translated validation paths account for the height change. Final design changes still need comparison. |
| 2026-11-19 | V1 | SVG pixel verification 28–30 | Actual paint outside the SVG, then deliberately clip that artwork | Real rendering passed; clipping correctly failed all four artwork cases | `.artifacts/verification/icon-negative-30-report.json`; negative fixture stays outside maintained tests. No product clipping change or relaxed paint assertion. |
| 2026-11-19 | D1–D6 | Catalog snapshot 30 | Desktop/mobile, light/dark baseline capture | 560 entry/profile captures completed; review and improvements in progress | `.artifacts/design/before/manifest.json` records the exact fixture and build hash. Earlier captures using a stale container default and an invalid heading selector are separately labeled invalid and are excluded. Captures are evidence for review, not completed design verdicts. |
| 2026-11-19 | D1–D3, D5 | Design commits `4b9b102`, `3917950`, `6f6c3ac` | Rendered review and eight shared/catalog/starter refinements | All overview specimens reviewed; interaction review has documented sampling limits | `docs/design-review.md` and `docs/design-coverage.json`; 140 catalog entries, 23 blocks, 88 families, 68 starter specimens, 27 localized specimens and 52 interaction groups. |
| 2026-11-19 | D08, V1 | Catalog snapshot 38 | Table regression across Chromium, Firefox and WebKit | 33 passed | `.artifacts/design/table-states-38.log`, `table-linux-39.log`; loading/error/empty content remains visible at both scroll positions in LTR/RTL. |
| 2026-11-19 | V2, V5 | Product source `6f6c3ac` | Final lint, builds, types, unit, copied examples, registry, release, website and bundle gates | Passed; 201 unit, 34 registry and 11 release cases; 6 visual comparisons | `.artifacts/design/final-*-40.log`, `visual-40.log`; initial gzip 277,785 bytes, catalog gzip 424,289 bytes and 12 deferred preview chunks. |
| 2026-11-19 | R2, R4 | Private candidate 0.2.0 from `6f6c3ac`; metadata `c866a17` | Two clean package builds and tarball-content review; exact original/proposed hash checks | Reproducible tarballs passed; 30 metadata proposals applied | `.artifacts/releases/0.2.0-internal-final-40/release-report.json`; all packages private/UNLICENSED, publication disabled. Exact consumer verification follows metadata commit. |
| 2026-11-19 | V1, V5 | Integrated 0.2.0 source `6f12c5d` | `npm run verify`, followed by Linux Firefox starter recovery | 201 unit and 471 catalog cases passed; all 63 distinct starter cases passed across platforms | `.artifacts/design/final-verify-42.log` returned failure solely because 20 macOS Firefox cases could not launch a profile. `final-admin-firefox-43.log` passed all 21 Firefox cases. Builds, lint, types and registry also passed. |
| 2026-11-19 | D4, D6 | Catalog 38 and corrected 44; fix `929bde4` | All-entry theme/mode/shape/direction/width geometry and intermediate-width image review | 140 entries / 35,840 distinct configurations passed across initial and corrected runs; 140 variation images reviewed | `.artifacts/design/variation-review.json`; D09 fixed invisible native input overflow on narrow RTL pages. Four intentional busy examples required corrected capture readiness. All nine findings are resolved; sampled state/overlay limits remain explicit. |
| 2026-11-19 | D09, V2, V5 | CSS fix `929bde4` | Package/catalog rebuild, scoped lint, choice-control journeys and visual comparison | 24 browser cases across three engines and six visual comparisons passed | `.artifacts/design/choice-*-44.log`, `visual-45.log`; native form submission, validation, keyboard behavior and reset retained. No public TypeScript contract changed. |
| 2026-11-19 | R1–R4, V5 | Private 0.2.1 metadata `002ca4f` | Two clean packs, 428 source-hash checks, 30 reviewed metadata proposals, exact-tarball registry consumers | Reproducibility, private manifests, Vite/Next builds/types/browser/boundaries and 23 registry installs per consumer passed | `.artifacts/releases/0.2.1-internal-final-44/` retains report, config, migration, tarballs and `consumer-verification.json`. Release tests 11/11 and registry tests 34/34 passed after metadata. No publication. |
| 2026-11-19 | V5 | Final local delivery audit | Requirement checklist, public guides/inventory, release notes, design evidence and handoff | Local implementation, design and private adoption work complete | V3 and hosted execution in V4 remain unperformed. User chose internal/private packages; no public registry decision is pending. |

## External prerequisites

The owner selected internal/private distribution; no public registry access or open-source license decision remains pending. Real private storage passed against a disposable service that has been cleaned up. Hosted CI, physical-device and screen-reader checks still require their actual environments; local automation does not establish those outcomes. Keep exact unperformed work listed in the ledger and goal status.

## Remaining work

Local feature implementation, the Apple Minimal design audit and private 0.2.1 delivery are complete. The [design review](design-review.md) records D01–D09 and precise coverage limits. The [release review](release-review-0.2.md) identifies the final tarballs and passing independent consumers. No further local implementation or packaging task is pending.

V3 still needs actual screen-reader, physical-device touch and OS autofill observations. V4 needs a hosted run of the committed workflows; local workflow validation and tests are already recorded. These require their real environments. No push, tag, package publication or deployment was performed, and the goal is not marked complete while those scoped observations remain outstanding.
