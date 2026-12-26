# Second workflow design pass

This pass refines the working states of all twelve workflows after the first design review. Changes live in the reusable components and their catalog examples. Existing theme tokens, application callbacks and recovery behavior remain the basis of each workflow.

| Workflow | Further improvements |
| --- | --- |
| AI chat | Editing is visible in the source message and composer; submission and execution have distinct status; completed tools carry less visual weight. Cancelling an edit returns focus to the composer. |
| Board and lists | Compact cards with an explicit Move disclosure, precise insertion markers while dragging, and list positions. Move controls retain keyboard access and touch targets. |
| Document editor | Preview, read-only and draft recovery hide inactive formatting controls. Reading typography is consistent, and Save has stronger emphasis only when work needs saving. |
| Document workspace | Selected documents show their folder location, including lazily loaded folders. Compact tree rows show open folders and known child counts; keyboard help is collapsible. |
| Security settings | Current sessions, expired connections and key metadata are easier to scan. Confirmations name the affected record or account, and secret reveal has a compact action area. |
| Scheduling | Busy month/week cells have bounded previews and a way to open every event. Agenda rows have clearer dates/times, editing retains occurrence context, and mobile controls fit their values. |
| Image editor | Loaded images use a compact source row. Crop ratios, guides, transforms and export details sit together; the preview fits narrow screens without clipping. |
| Website content | The product hero shows an example project note. Successful pricing choices remain visible on the chosen plan and interval. Resource filters, reset and gallery/pagination controls fit narrow layouts. |
| Reporting | Donut legends show patterned marks, values and shares. Sparkline/scatter guides follow selection, scatter marks are larger, and heatmap selection highlights its axes. Only complete coordinate pairs determine scatter domains; incomplete records remain inspectable. |
| CSV import | Destination/source/sample mapping rows replace the loose field grid. A compact file summary leaves room for the current step; progress, retry, cancellation and reports appear before long row details. |
| Search and help | Query/topic context remains visible, searches can be cleared with focus recovery, and articles offer a direct support handoff. |
| Onboarding | Resumed and finished setup have distinct summaries; completed rows are compact, saved tours name their next step, and completed tours use quieter actions. |

## Review and verification

Independent review signed off all twelve workflows. The final production snapshot passed all 30 focused Chromium journeys and 192 layout checks: twelve routes at 360, 768, 1024 and 1440px, in light/dark Neutral and Ocean. No page overflow or runtime errors were observed. Review inspected 48 default desktop/mobile light/dark captures plus editing, selection, recovery, dense content, dialogs and completion states.

Package/catalog production builds, UI TypeScript, scoped ESLint for 30 TypeScript files, 180 unit/integration tests, and 140 copied examples with 115 inventory mappings passed. Board/import checks also passed four WebKit journeys; the separate native CDP touch journey is Chromium-only. Semantic contrast checks covered 128 pairs across eight themes in both modes, with a minimum ratio of 4.89:1. All thirteen changed stylesheets have defined token references.

The existing browser journeys now check Cancel edit focus recovery, the board Move disclosure and focus return, access to every event on a busy calendar day, scatter domains with incomplete pairs, pricing receipts after successful saves, and resource-filter reset focus. Review also found and verified repairs for narrow crop clipping, clear-input scroll overflow and the idle secret-copy action gap. Physical devices and screen-reader speech were not exercised.

The final workspace TypeScript check passed UI, tokens, auth and admin, but two concurrently edited catalog examples still supply an unrecognized `teamAction` message key: `localized-ai-security-preview.tsx` and `localized-compositions-preview.tsx`. These files are outside this design pass and were preserved. A narrow integration correction removed unsupported `dir` from navbar menu content while retaining direction on its menu root.

Evidence is stored in `.artifacts/workflow-design-pass-2/`, including the final browser log, layout/contrast/token reports, per-family captures, independent review and source hashes. `site-final/` preserves the reviewed production bundle, and `verified-source/` preserves the 44 tracked source/test/style inputs used for this review. Their hashes matched the working files after the final run.

Concurrent localization work now overlaps the same component files. Those additions are preserved. Implementation changes remain in the working tree so this pass does not commit another chat's unfinished localization dependency graph. The review report and handoff are committed separately. No push, publication or deployment was performed.
