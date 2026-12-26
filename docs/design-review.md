# Evenkit design review

The subsequent [design refresh](design-refresh.md) covers the catalog experience, shared surfaces and starter hierarchy after version 0.2.1. The evidence below remains the historical review of that release.

The Apple Minimal pass preserves the token system and improves spacing, content width, action order, focus treatment and mobile recovery states. The implementation is in `4b9b102`, `3917950`, `6f6c3ac` and `929bde4`. The final RTL correction ships in private version 0.2.1, with package/registry metadata aligned in `002ca4f`.

The [coverage manifest](design-coverage.json) links every catalog entry, registered block, public component family and admin specimen to its evidence. Its status names distinguish overview review, composed-family review and sampled interaction review. A captured image alone does not establish a completed review.

## Changes and evidence

All artifact paths below are relative to the repository root. Images and test output are retained locally under `.artifacts/design/`; they are not shipped inside the packages.

| Finding | Result | Before and after evidence |
| --- | --- | --- |
| D01: input adornments crowded the four-column desktop field grid | Increased the example grid's minimum column width using the existing 320px token | `before/fields--desktop-light--1.png`; `after-batch-1/fields--desktop-light--1.png` |
| D02: full-width theme color inputs caused excessive vertical travel | Two columns when the builder has sufficient width; one column on narrow screens | `before/theme-builder--desktop-dark--1.png`; `after-batch-1/theme-builder--desktop-dark--1.png`; `critical-final/theme-builder--mobile-dark.png` |
| D03: the profile integration form stretched across the catalog | Applied the reading-width token, added a heading and separated demo outcomes | `before/form-integration--desktop-light--1.png`; `after-batch-1/form-integration--desktop-light--1.png` |
| D04: demo controls preceded the starter's working content | Moved the existing disclosure below the active view | `admin-before/dashboard--mobile-light.png`; `admin-current/dashboard--mobile-light.png` |
| D05: starter route headings had an inconsistent focus treatment | Applied the shared focus-ring and radius tokens | Current starter navigation checks in `admin-chromium-36.log` and `admin-linux-36.log` |
| D06: the durable-storage route lacked consistent page gutters and a top-level heading when disabled | Added token-based standalone spacing and an h1 | `admin-current/durable-disabled--mobile-light.png`; `admin-conditional-corrected/` |
| D07: a long notification action compressed the mobile heading into single letters | Allowed the header's content to wrap as a group before its action | `admin-before/notifications--mobile-light.png`; `admin-current/notifications--mobile-light.png` |
| D08: table error messages were centered across off-screen columns | Constrained loading, empty and error content to the visible scroll area and retained it while scrolling | `admin-errors-corrected/documents-error--mobile-light.png`; `admin-tables-final/documents-error--mobile-light.png`; `critical-final/data-table-error--mobile-dark.png` |
| D09: invisible native choice inputs created horizontal page overflow in narrow RTL layouts | Contained those inputs within their controls while preserving native form behavior | `variation-final-43/checkbox-rtl-overflow.png`; `variation-corrected-44/checkbox-rtl-fixed.png`; `choice-chromium-44.log`, `choice-linux-44.log` |

No further change was justified by the reviewed overview images. The catalog's example controls remain identifiable as demonstration controls. Host-owned text and intentionally long labels remain intact.

## Review coverage

- **140 catalog entries:** all 560 desktop/mobile and light/dark overview captures reviewed, with fresh ready-state captures for 11 asynchronous entries. Changed field, theme-builder and form examples were reviewed again after the edits.
- **23 registry blocks and 88 public component families:** mapped to their rendered catalog compositions. Shared internal modules such as field framing, authentication layout, chat attachments and tree navigation are reviewed through their consumers. This does not imply a separate screenshot or interaction for every exported symbol.
- **68 starter specimens:** default, loading, error, authentication, recovery, record-detail and mobile-navigation states reviewed. The 14 environment-dependent specimens use isolated routes and fictional intercepted responses; they establish UI appearance only. Real provider verification remains separately recorded in the expansion ledger.
- **27 localized specimens:** 108 overview crops reviewed. The sticky catalog header and unrelated floating launcher were hidden only for these crops. Chat is reviewed through its actual expanded and floating journey states.
- **52 interaction groups:** 155 selected frames reviewed from the instrumented journeys, covering overlays, selections, forms, tables, files, chat, editors, workflows, reporting and recovery. A further 40 current captures cover inline and cell conflicts, repeated-field validation, the form error summary, invalid theme drafts, open date and member pickers, and table loading/empty/error states across all four profiles.

The baseline profiles are 1440×1000 and 360×900, light and dark, neutral palette, rounded corners, en-US, UTC, device scale 1 and reduced motion. Journey tests also exercise intermediate widths, RTL, other palettes and square corners. Eight-palette contrast and theme checks complement this review; the six committed visual scenarios include mobile dark square controls. This is representative variation coverage, not a visual review of every combination of theme, shape, language, viewport and state.

## Final variation audit

All 140 entries passed overview geometry checks at 360, 768, 1024 and 1440px across eight themes, light/dark, rounded/square and LTR/RTL: 35,840 distinct configurations. The initial run found D09; affected controls passed the corrected run. Four entries deliberately display busy specimens, so their readiness checks were corrected without removing those specimens. Reports are `variation-final-43/report.json`, `variation-corrected-44/report.json` and `variation-localization-44/report.json` under `.artifacts/design/`.

One additional 768px or 1024px variation image per entry was reviewed in 18 contact sheets. Very tall icon/localization images retain their earlier detailed crop evidence; preview crops do not replace dedicated overlay captures. Explicit nested direction/theme scopes remain intact. Reduced-motion preference alternates by width in the geometry sweep, while existing focused journeys check motion behavior. The manifest records these limits beside the per-entry evidence.

## Verification and exclusions

The table regression passes 11 Chromium and 22 Linux Firefox/WebKit checks. It verifies message bounds in LTR and RTL at both horizontal scroll positions. The preceding starter changes pass all 63 admin checks across the three engines. Final source checks pass lint, package/application builds, types, 201 unit cases, 140 copied examples and 115 mappings, 34 registry cases, 11 release cases, independent website consumers, and six visual comparisons. Logs use batches 36, 39 and 40 under `.artifacts/design/`. The final choice-control correction passes eight checks per engine, 24 total; six visual comparisons pass again in batch 45. The integrated 0.2.0 gate and exact 0.2.1 tarball consumers are recorded in [the release review](release-review-0.2.md).

Earlier failed captures are retained but excluded: stale container fixtures, premature loading/error readiness, incorrect retry labels and the misspelled MultiSelect fixture option. Their corrected captures are linked in the manifest. Two instrumented journey failures were timing effects from screenshot insertion; both original tests passed without instrumentation in `original-journey-36.log`. Instrumented captures are not a substitute for the normal test suite.

State-group instructions describe the intended journey. Selected frames do not establish every clause of every instruction: some assertion targets sit outside the captured viewport. Direct current captures close the main new-control and table gaps; the manifest retains this limit on the remaining samples. The localized shell crop also hides its header with the catalog header, so shell navigation evidence comes from the shell journeys and starter captures.

Manual screen-reader use, physical-device touch, OS one-time-code autofill and a hosted CI run remain unperformed. Automated semantics checks, emulated viewports and a local WebKit run do not establish those outcomes. The local design audit is complete with the sampling limits above. The expansion goal remains open for those explicitly recorded external observations.
