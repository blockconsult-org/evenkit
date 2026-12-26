# Application workflows

These twelve additions are exported from `@evenkit/ui` and available as live, copyable catalog examples. They use the existing theme tokens, controls, dialogs, safe Markdown renderer, tables, and chart frame. Operations that need a server are supplied through application callbacks. Catalog adapters run locally and expose failure controls for trying recovery.

| Area | Catalog route | Main exports | Integration guide |
| --- | --- | --- | --- |
| AI chat | `#ai-workflows` | `AiChatWorkflow`, `ToolExecutionCard`, `ModelContextSelector` | [Chat and security](ai-security-workflows.md) |
| Boards and lists | `#kanban-board` | `KanbanBoard`, `ReorderableList` | [Boards and imports](board-import-workflows.md) |
| Document editing | `#document-editor` | `DocumentEditor` | [Editing and trees](editor-tree-workflows.md) |
| Document workspace | `#document-workspace` | `TreeView`, `FolderPicker`, `DocumentWorkspace` | [Editing and trees](editor-tree-workflows.md) |
| Security settings | `#security-settings` | `SecuritySettings`, `ApiKeyCreation` | [Chat and security](ai-security-workflows.md) |
| Scheduling | `#scheduler` | `Scheduler`, `applySchedulerChange` | [Scheduling and images](schedule-image-workflows.md) |
| Image editing | `#image-editor` | `ImageEditor`, `exportImageCrop` | [Scheduling and images](schedule-image-workflows.md) |
| Website content | `#website-content` | `PricingComparison`, `Testimonials`, `LogoStrip`, `TeamSection`, `ResourceIndex`, `ImageGallery` | [Content and reporting](content-reporting-workflows.md) |
| Reporting | `#chart-extensions` | `DonutChart`, `Sparkline`, `Heatmap`, `ScatterPlot` | [Content and reporting](content-reporting-workflows.md) |
| CSV import | `#csv-import` | `CsvImport` | [Boards and imports](board-import-workflows.md) |
| Search and help | `#help-center` | `SearchResults`, `useSearchResults`, `HelpCenter`, `SupportContact` | [Search and onboarding](search-onboarding-workflows.md) |
| Product onboarding | `#product-onboarding` | `ProductOnboarding`, `GuidedTour`, `ContextualHelp` | [Search and onboarding](search-onboarding-workflows.md) |

Load `@evenkit/tokens/css` before `@evenkit/ui/css`. Copy the catalog example as a starting page, then replace its local adapters with authenticated operations. Resolve mutation callbacks only after the application confirms success. Treat abort signals as requests to stop, and reconcile uncertain server outcomes before retrying. The import adapter receives stable row idempotency keys; the document workspace passes revisions for concurrency checks.

The rich editor supports a documented Markdown subset and retains unsupported syntax in source mode. Scheduling offers finite daily and weekly recurrence, with daylight-saving validation and occurrence/series choices. Image export uses quarter-turn rotations and bounded raster dimensions. The guides document these boundaries and the callbacks that extend them.

After editing the chat/security, website, or reporting example source, run `node scripts/generate-workflow-examples.mjs`. The catalog stores these examples as generated TypeScript strings so browser tests can import catalog metadata without executing stylesheet imports. `npm run verify:examples` checks source freshness and compiles every copied example.

The tree follows the [W3C APG treeview keyboard model](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/). All components provide keyboard alternatives for pointer operations. Browser tests exercise keyboard and emulated touch behavior; physical assistive-technology testing remains a separate validation step.

Run `npm run build:packages`, `npm run build --workspace @evenkit/catalog`, `npm run typecheck`, `npm run lint`, and `npm test` before browser verification. The six new browser specs are `ai-security`, `board-import`, `editor-tree`, `schedule-image`, `search-onboarding`, and `content-reporting`. Use a distinct `KIT_CATALOG_PORT` and Playwright `--output` directory for concurrent runs, because Playwright clears its output directory at startup.
