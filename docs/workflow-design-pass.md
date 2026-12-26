# Workflow design improvement pass

All twelve application workflows now have a design pass in their reusable components and complete catalog examples. The changes use the existing theme tokens and retain application callback, persistence, recovery and keyboard contracts.

| Workflow | Component improvements |
| --- | --- |
| AI chat | A 720px reading width, author rows and distinct user messages; compact model/context controls; clear tool, approval and failure states; integrated composer and dialog actions. |
| Board and lists | Stronger column/card hierarchy, metadata and ownership, compact movement controls, useful filtering/empty states, and dense reorderable list rows. |
| Document editor | Grouped icon toolbar with tooltips, mode selection, readable document canvas, save status, and distinct draft/error recovery. Controls respond to the editor pane width. |
| Document workspace | Clearer tree selection and nesting, lower-priority keyboard help, a visible resize grip, useful empty/loading/error views, and compact mobile navigation. |
| Security settings | Divided sections with concise descriptions, device/app identity, clear action priority, useful key empty states, and focused reveal/confirmation dialogs. |
| Scheduling | Date and event hierarchy, grouped navigation, today treatment, a compact mobile month grid, agenda rows, and a focused event form. Month-to-day drilldown transfers keyboard focus. |
| Image editor | File-entry stage, optional sample image, framed crop preview, grouped transform controls, output details, and saved-image download. |
| Website content | Display-scale hero and original editorial artwork; section rhythm; compact pricing intervals and aligned plans; open testimonials; editorial resource rows; gallery controls and compact team identities. |
| Reporting | Donut totals and selected shares; sparkline headline values and date range; accurate scatter point legend; lighter heatmap boundaries and scale; content-driven chart heights. |
| CSV import | Four-step progression, file and mapping context, preview/result hierarchy, status badges, completion states and focused recovery actions. Reset restores focus after enabling the file chooser. |
| Search and help | Search before mobile taxonomy, compact topics, clear result titles and facets, responsive pagination, readable articles and support form. |
| Onboarding | Progress and next-action emphasis, connected checklist rows, quieter completed steps, contextual tour indicators, and compact mobile navigation. |

`ChartFrame` now accepts an optional `legend` node. This lets coordinate charts identify observations and lets category/scale charts supply the appropriate legend while preserving the default series legend elsewhere. No dependency or token palette was added.

## Verification

The package and catalog builds passed, as did UI TypeScript, scoped ESLint, 122 workspace unit/integration tests, and compilation of 140 copied examples with 115 inventory mappings. All 30 focused Chromium journeys passed. WebKit checks cover board/import and scheduling/image editing, including the calendar focus fix; native touch injection remains a Chromium-only check. The final CSV reset-focus correction has a targeted browser regression in the existing import journey.

All twelve routes passed 192 layout checks: 360, 768, 1024 and 1440px in light/dark Neutral and Ocean. No page overflow or runtime errors were observed. Desktop/mobile light/dark inspection included selected documents, recovery, confirmations, calendar forms, loaded image editing, import mapping/results, articles, support and completed onboarding. Eight-theme semantic color checks passed 80 foreground/background pairs; the minimum measured ratio was 5.28:1. The 13 changed stylesheets have no undefined token references; the workspace pane width is an intentional runtime variable.

Independent review signed off all twelve workflows and rechecked the calendar focus regression, mobile pagination, import completion, chat reading width, dark editor selection and donut value sizing. Review also caught status-label wrapping, hover overflow and an orphaned mobile navigation label; those were corrected. macOS WebKit uses Option-Tab to include native buttons, which the keyboard regression checks explicitly.

The verified build snapshot passed UI TypeScript. A later repository-wide check passed catalog, auth, token and admin checks but encountered new concurrent localization-test errors: missing required labels in `date-localization.test.ts` and an unsupported `columnId` property in `localized-media.test.ts`. Those files are outside this pass and were preserved. Earlier concurrent catalog errors had been resolved by that check. Full lint was not claimed for the concurrently changing checkout. Physical touch devices and screen-reader speech were not exercised.

Evidence is under `.artifacts/workflow-design-pass/`, including the final browser log, unit/example/build logs, token and contrast audits, layout matrix, and before/final screenshots. Independent review is in `.artifacts/workflow-design-review/final/`; the per-workstream design directories retain additional active-state captures. No publication or deployment was performed.
