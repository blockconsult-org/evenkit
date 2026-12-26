# Evenkit design refresh

19 November 2026. This pass refines the existing Apple Minimal direction after the private 0.2.1 release. It preserves the system typography, eight palettes, light/dark appearances, corner options and component APIs.

## Changes

| Area | Result |
| --- | --- |
| Catalog navigation | Search and its result count share one control. The header is shorter, with accessible labels retained for search, theme and corners. A section label gives each entry context. |
| Live examples | A consistent surface and inset spacing distinguish the interactive example from its documentation. |
| Usage code | Long examples start in a keyboard-scrollable region and can expand. Copying always includes the complete source. Browsing to another entry resets expansion and copy feedback. |
| Homepage | The interactive specimen has a shared canvas with lighter elevation. Palette and collection copy is clearer. Stale example counts were removed and version labels use the package version. |
| Shared components | Navigation has a subtle background; cards use smaller mobile gutters; page actions align with their heading; table headings and pagination use quieter typography. Focus and selection remain visible. |
| Dashboards | Report headings are subordinate to page titles. Mobile summaries align labels with values and separate measurements with rules. |
| Settings | Active navigation uses a filled selection without an additional accent border. |
| Starter | Workspace metadata sits above the page title. Consistent gutters and a divider separate the page introduction from its content. The dashboard's duplicate heading was removed; refresh remains available below the summary. |
| Onboarding | Narrow workspace shortcuts wrap between controls, avoiding a split word in the Documents action. |

Implementation commits: `99e7d45`, `7ffb909`, `4eba697`, `a9d1b7f`.

## Rendered review

Evidence is retained locally in `.artifacts/design-refresh/`, which is ignored by Git.

- Reviewed all 140 catalog entries in 280 captures: desktop at 1440px with Neutral/light/rounded/LTR, and mobile at 360px with Ocean/dark/square/RTL. The report records no page-width overflow. The 14 contact sheets are in `overview/sheets/`.
- Inspected full catalog and homepage screens at 1440px and 390px, and the dashboard, records, settings, team, documents and notifications starter screens at 1440px and 360px. Full screens include navigation and page context, which preview crops omit.
- Checked the mobile onboarding correction separately in `onboarding-final-360.png`. The initial overview captures predate that final correction.
- The desktop document-library capture initially showed its loading state. `admin-after-documents-ready-1440.png` adds the populated state.
- Five entries required recapture after automatic scrolling moved their preview outside the screenshot clip. `capture-repair.log` records successful captures; `overview/report.json` combines the corrected results.

The overview crops show up to 1050px of each example. They assess layout and hierarchy; they do not claim a new inspection of every lower section, overlay, translated string or conditional state. The earlier release review retains that broader state evidence. Existing interaction tests cover behavior affected by this pass.

## Verification

- Package, catalog and starter builds, repository typechecking and lint passed. All 201 unit tests passed.
- All 472 distinct catalog Chromium cases passed across the full run and three isolated reruns. The full command itself reported 469 passes and three artifact-close errors: a concurrent targeted run shared Playwright's output directory and removed trace files. Those three cases passed with a dedicated output directory (`browser-repair.log`).
- All 21 starter Chromium cases passed (`admin-tests.log`).
- All 32 targeted Linux Firefox/WebKit cases passed (`linux-tests.log`), including the new keyboard expansion test, cards, tables, reports and shell localization. The earlier macOS WebKit run passed 13 cases and failed three focus assertions; the matching Linux checks passed. These are distinct environment results.
- The final onboarding correction passed five Chromium cases (`onboarding-tests.log`) and ten Linux Firefox/WebKit cases with one worker (`linux-onboarding-retry.log`). An earlier concurrent Linux run passed six and timed out on four; the isolated run passed all ten. Run browser jobs within the VM's capacity and give concurrent Playwright commands separate output directories.

The main runs use an immutable `catalog-fixture/`; the onboarding correction uses `catalog-final/`. The package manifest version remains 0.2.1, and the retained 0.2.1 tarballs have not been modified.

Manual screen-reader tasks, physical-device touch, OS autofill and hosted CI execution remain outside the evidence collected here. Local WebKit automation is not a physical Safari test.
