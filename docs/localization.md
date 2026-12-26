# Localization

`LocaleProvider` scopes interface messages, formatting locale, and direction. Components still work without it, using their English defaults. Applications own translated dictionaries and product content.

## Scope and precedence

The provider defaults are `locale="en-US"` and `dir="ltr"`; `useLocale()` returns those values outside a provider too. An optional `useLocale(fallbackLocale)` argument preserves a component’s legacy default only when no context exists: Scheduler uses `en-GB`, and the copied RecordDetail block uses `en`. A direction-only scope created without a parent locale uses the kit’s `en-US` default; direction never determines a language. Native DOM direction remains inherited when no provider or component direction is configured, preserving existing `<div dir="rtl">` applications. Each setting inherits independently. A nested provider that changes only `locale` keeps its parent's direction. Arabic examples must specify `dir="rtl"`; the provider does not infer direction from a language tag.

Messages resolve in this order:

1. Explicit component props or `labels` keys.
2. The nearest provider's namespace keys.
3. Parent provider namespace keys.
4. The component's English defaults.

Namespaces merge by key. Missing keys and runtime `undefined` values preserve the fallback; empty strings are deliberate overrides for interface copy. Validation diagnostics fall back to a nonempty default when an empty translation would otherwise clear native validity. Function messages replace the corresponding function as a whole. Treat dictionaries as immutable and replace their object reference when changing them.

`LocaleMessages` is a typed partial dictionary. Each maintained component registers its own namespace through TypeScript module augmentation. English defaults stay with their component, so adding a namespace does not create a runtime registration step or a dependency from the provider onto every control.

```tsx
"use client";

import { LocaleProvider, type LocaleMessages } from "@evenkit/ui";
import type { ReactNode } from "react";

const messages: LocaleMessages = {
  inlineEdit: {
    edit: "Bearbeiten",
    editLabel: label => `${label} bearbeiten`,
    save: "Speichern",
    cancel: "Abbrechen",
  },
};

export function GermanInterface({ children }: { children: ReactNode }) {
  return <LocaleProvider locale="de-DE" dir="ltr" messages={messages}>
    <div lang="de-DE" dir="ltr">{children}</div>
  </LocaleProvider>;
}
```

This example intentionally supplies a partial dictionary. Unspecified interface strings remain English. The catalog's localization example supplies the messages for both demonstrated editors in German and Arabic; it is an application example, not a published language pack.

## Server rendering and portals

The provider is a client component with deterministic server-renderable defaults. It does not read `navigator`, mutate `document`, or keep a shared mutable locale. Supply the same initial locale on the server and client. Invalid or empty locale tags throw rather than silently falling back to the machine's locale.

In React Server Component applications, define or import dictionaries containing functions inside a client wrapper. Functions cannot cross the server-to-client props boundary. Locale strings and serializable product data can cross that boundary normally.

The provider adds no DOM element. Set `lang` and `dir` on the application subtree. Migrated controls resolve their own root direction from an explicit component `dir` first, then the provider. The provider also scopes the Radix and Base UI direction contexts for primitive keyboard behavior. Use a provider or explicit primitive direction for portaled keyboard interactions; a native ancestor alone cannot configure a portal outside that ancestor.

`useLocaleDirection()` returns the configured native direction, or `undefined` when it should inherit from the DOM. Compound components wrap descendants in the always-mounted `LocaleDirectionProvider` so explicit fieldset or group directions override an outer locale scope without remounting uncontrolled inputs. Native `dir="auto"` remains on the wrapper and suppresses fixed directions on its descendants; primitive keyboard direction keeps the parent LTR/RTL setting. Choose explicit `ltr` or `rtl` when keyboard order must match a particular direction. A nested explicit `LocaleProvider` starts a new scope.

React context reaches portals, but DOM attributes from a parent element do not. Give portaled surfaces their resolved direction and language, especially when composing primitives that have not yet adopted the provider:

```tsx
const { locale, dir } = useLocale();
// Within a Dialog root, with a DialogTitle and DialogDescription:
<DialogContent lang={locale} dir={dir}>...</DialogContent>
```

Changing language preserves the identity, drafts, and requests in InlineEdit and RepeatableFieldGroup. Their built-in notices store a semantic state and arguments, then render with the current messages. Host-provided errors, names, and rich content remain unchanged until the host replaces them. NumberField (including Currency, Percentage and Unit variants) keeps invalid or incomplete drafts in their original input locale until cleared or validly committed; valid drafts reformat. SliderField and RangeSliderField retain their existing locale-change behavior: they reformat the committed number and discard an unfinished numeric draft.

## Formatting and validation

`useLocaleFormatters()` binds `formatNumber`, `formatDateOnly`, `formatTimestamp`, and `formatFileSize` to the active locale. An explicit `options.locale` wins. The original pure functions remain deterministic and usable in server code with explicit options.

Calendar dates use Gregorian dates in UTC. Timestamps still require an explicit input offset and display timezone. A locale does not choose a timezone. File size unit symbols remain conventional SI or IEC symbols.

Browser `validationMessage` belongs to the browser's language, not the provider. Use the component's host validation/error API when validation copy must match the application language. Library configuration errors and developer exceptions remain English diagnostics. Pure parsers must use typed result codes or structured arguments before their messages become translatable; translated strings must not become control-flow keys.

## Component compatibility

InlineEdit keeps its existing string `labels.editLabel` override. Its provider namespace uses a function `editLabel(label)` so one dictionary can name different fields. RepeatableFieldGroup keeps the same `labels` API; its default row labels and notices follow the active provider. An explicit `getRowLabel` is host content.

Tag uses `tag.remove(name)` for its removal button; `name` is the string child or `null` for rich children. An explicit `removeLabel` wins over instance `labels.remove` and the provider. AvatarGroup uses `avatarGroup.overflowLabel(count, names, locale)` for the accessible overflow name and `overflowText(count, locale)` for its visible count. The names are the hidden avatars' unchanged host names. Default counts use the scoped numbering system without grouping, preserving the provider-free `+2` display. Both components accept partial instance `labels`; host tag content and avatar names remain unchanged.

SliderField and RangeSliderField share `sliderField` messages. Use `invalidIssue(issue, locale)` for structured numeric diagnostics. An explicit component `labels.invalidIssue` wins, followed by its legacy `labels.invalid(message)` override, then the provider's formatter. This preserves existing consumer code without requiring translations to inspect English messages. OTP interface text follows the scope, while its native code input stays LTR to preserve code order.

Chat keeps its original `ChatLabels` shape; additive `ChatInterfaceLabels` supplies default titles, launcher and composer attachment copy. Explicit `title`, `launcherLabel`, attachment props and per-instance labels still win. Optional `deleteChatLabel`, `characterLimitLabel`, source `previewLabel`, and Markdown `imageLabel` callbacks translate whole messages; legacy per-instance string overrides remain authoritative over provider callbacks. Chat history search uses the scoped locale. Code contents remain LTR while their surrounding controls follow the interface direction. Markdown footnote back-reference names use `footnoteBackLabel(referenceIndex, occurrence, locale)`; the reference index is zero-based.

Native resets are deferred until React's delegated `onReset` has had a chance to cancel the event. Cancelled resets preserve active editing and pending changes. Accepted resets invalidate pending work. A repeatable host must respect the supplied AbortSignal and use a revision or compare-and-set guard if same-ID values can change externally while awaiting a response. Optimistic structural commits are allowed; cancellation cannot roll back an array the host has already committed.

## Workflow contracts

Kanban and ReorderableList translate pending, saved and rollback notices from semantic state. Native or configured RTL direction controls horizontal keyboard moves. A language change updates the list’s built-in column caption without resetting item order. ReorderableList resolves `columnLabel`, then instance `labels.listColumn`, then its scoped column message. Model failures expose `KanbanIssueError.code`; service errors remain host text inside the localized rollback sentence.

ImageEditor keeps the decoded source, crop, guides and pending export across a locale change. `ImageCropError.issue` identifies crop/output failures with structured dimensions. Default ratio tiles use separate short labels instead of parsing translated text; hosts can supply `aspectRatios[].shortLabel`. Scheduler uses `SchedulerIssueError.issue` for clock changes, recurrence, conflicts and validation. Its explicit display timezone and offset-bearing event timestamps remain required domain inputs; locale changes neither timezone nor canonical values. Display dates use the model’s Gregorian calendar, including locales with a different calendar extension. Nonempty service messages remain verbatim; blank failures use the current generic recovery message.

CSV parsing and mapping expose `CsvIssueError.issue`. `prepareCsvRowsDetailed()` retains ordered issue metadata for current-language rendering. The existing `prepareCsvRows()` keeps its original object shape and English `messages`, and `onImportRow` receives that legacy shape. Field and row validation callbacks still own their text. UI reports regenerate after a locale change; `csvErrorReport()` also accepts optional header/status labels while keeping its original defaults and spreadsheet-formula protection. Status identifiers, record keys and idempotency keys remain canonical.

Copied registry blocks register namespaces with `declare module "@evenkit/ui"`; those types travel with their source. DashboardBlock translates reusable summary/activity headings and inherits numeric formatting. RecordDetail retains its explicit `locale` and `backLabel` precedence, with `workflowLabels` for its nested editor. RecordWorkflow stores drafts, cancellation, saved names and failures separately from rendered copy, so a locale change preserves pending work. Project names, notes, metadata labels, activity content and nonempty service errors remain host content. Record status IDs remain `draft` and `active` while their display names translate.

## Migration inventory

This is the reviewed migration queue, not a claim that all namespaces have shipped. The status is scoped to the localization work; existing English behavior remains supported. Component owners update these dispositions as their changes pass checks.

| Family / source modules | Interface strings to migrate or audited boundary | Disposition |
| --- | --- | --- |
| `localization`, `inline-edit`, `repeatable-field-group` | Common field cues; edit/save/cancel/reload names; pending/success/error/conflict notices; row names, removal names, limits | Foundation and two editors migrated; focused SSR tests pass. Browser example covers language changes and a dialog portal. |
| `field-frame`, `field`, `form-controls`, `select`, `selection-controls` | Required/optional cues; search clear; password visibility; choice open/clear/empty/loading; select placeholder; summary/dirty/save status; copy names/status; progress/meter values | Migrated namespaces: `common`, `form`, `searchField`, `passwordField`, `combobox`, `autocomplete`, `saveStatus`, `select`, `copyAction`, `progress`, `meter`. Explicit props remain authoritative. Native validation messages remain browser-owned. |
| `otp-field`, `slider-field`, `split-button` | OTP validation; slider thumb names/value output/validation; related-action menu label | Migrated namespaces: `otpField`, `sliderField`. Slider errors receive structured NumberIssue values. OTP code entry deliberately stays LTR. SplitButton has host-owned labels and inherits direction. |
| `feedback`, `dialog`, `overlays`, `tooltip`, `navigation` | Loading, close, account menu, toast region, navigation/breadcrumb/pagination names and count text; portaled direction | Migrated namespaces: `feedback`, `dialog`, `toast`, `accountMenu`, `breadcrumbs`, `navbar`, `pagination`. Tooltip content stays host-owned; its portal resolves direction. Dedicated SSR checks and the localized feedback browser journey pass (run 26). |
| `number-field`, `number-field-utils`, `date-controls`, `date-calendar`, `date-utils`, `multi-value`, `formatting` | Parse/constraint messages; calendar navigation and selection; range status; remove/clear/search choices; number/date locale defaults | Migrated namespaces: `numberField`, `multiValue`, `calendar`, `dateControls`. FormattedDate/Timestamp inherit locale and configured direction; pure helpers remain server-compatible. Dedicated value/format unit checks and three browser journeys passed. |
| `data-table`, `data-table-cell`, `table-controls`, `remote-table`, table expansion/window/editable cells | Sorting/filter/selection/pagination names, visible/total counts, loading/error/empty messages, row actions, saved views, edit conflicts | Migrated namespaces: `dataTable`, `tableExpansion`, `tableRowDetails`, `tableWindow`, `savedTableViews`, `sortControl`, `bulkActionBar`, `columnSettings`, `remoteTable`. Semantic notices, numeric formatting and portal direction verified; headers, record values and server errors stay host-owned. |
| `workspace-settings`, `team-members`, `role-capability-editor`, `invitation-acceptance`, `audit-viewer`, `activity-timeline`, `notifications`, `persistent-feedback` | Workspace search/empty names; appearance options; member/invitation columns/status/actions/dialogs; role/capability states; notification counts/actions; banners | Migrated namespaces: `workspaceSwitcher`, `settingsLayout`, `appearancePreferences`, `teamMembers`, `roleCapabilityEditor`, `invitationAcceptance`, `auditViewer`, `activityTimeline`, `notificationList`, `persistentBanner`, `connectionStatus`, `unreadIndicator`, `teamAction`. Eleven SSR checks and both browser journeys pass (run 26). Workspace names, roles, event descriptions and capability reasons stay host-owned. |
| `upload-queue`, upload model helpers, `document-library`, `media-preview`, `image`, `chat-attachments` | Queue and preview names, upload states/retry/remove/cancel, size/type/limit failures, empty states | Migrated namespaces: `image`, `chatAttachments`, `uploadQueue`, `fileInput`, `fileRow`, `filterBar`, `appliedFilters`, `filePreview`, `fileLightbox`, `documentLibrary`, `documentRequest`. Typed document-loader failures translate without refetching. Seven focused unit checks and four localized media browser journeys passed (run 26), including cancelled and accepted native reset across host rerenders. Filenames, URLs and server rejection details stay host-owned. |
| `chat`, `chat-types`, `chat-history`, `chat-messages`, `chat-composer`, `chat-sources`, `chat-markdown`, `code-block` | Existing ChatLabels; history/copy/send/retry/status, attachment-region fallback, source preview/open names, copy code | Migrated namespaces: `chat`, `chatSources`, `chatMarkdown`, `codeBlock`. Existing full ChatLabels objects and singular overrides remain compatible; whole-message callbacks cover deletion, limits, source names, image alternatives and footnote back references. Local SSR/integration checks and both browser journeys pass (run 23). User/assistant messages, titles, suggestions, source titles and code remain content. |
| `auth-*`, `admin-shell`, `navbar-parts`, `command-palette`, `step-indicator`, `data-workflows` | Authentication fields/actions/status, shell navigation names, command empty/loading, step progress and workflow recovery | Migrated namespaces: `auth`, `adminShell`, `commandPalette`, `stepIndicator`. NavbarBrand/NavbarAccountControl inherit configured/native direction and keep host copy. Auth built-in errors/default success are semantic; four localized auth and seven existing auth browser checks passed in run 21, and both shell journeys passed in run 26. Consumer navigation items and server auth errors stay host-owned. |
| `chart-*`, `charts`, `reporting`, `statistic` | Chart controls, empty/loading/error, accessible summaries, report period/comparison/export, deltas | Migrated namespaces: `charts`, `chartExtensions`, `reporting`, `exportAction`, `statistic`. Six unit checks and both reporting browser journeys pass (`localized-reporting-21b.log`). Numeric Statistic defaults follow locale; host formatters, dataset names, axis labels and units stay unchanged. Chart geometry and keyboard order remain physical. |
| `ai-workflows`, `security-settings` | Tool execution, model/context selection, retained request notices, credential and session recovery | Migrated namespaces: `toolExecutionCard`, `modelContextSelector`, `aiChatWorkflow`, `securitySettings`, `apiKeyCreation`. Five focused SSR checks and four browser journeys pass (run 26). Host results and security policy reasons stay unchanged. |
| `image-editor`, `scheduler`, `kanban`, `reorderable-list`, `csv-import` | Model validation, save/rollback/cancellation notices, toolbar names, counts, mapping and error reports | Migrated namespaces: `imageEditor`, `scheduler`, `kanban`, `reorderableList`, `csvImport`. Pure typed issues retain English compatibility. Five workflow SSR checks and twenty model checks pass; four browser journeys pass, including live language changes and blank service failures (run 25). Host records, schema labels, callbacks and nonempty service errors stay unchanged. |
| `document-editor`, `document-workspace`, `tree-view`, `theme-builder` | Editing, tree actions, validation, save/export states and generated preview chrome | Migrated namespaces: `documentEditor`, `documentWorkspace`, `treeView`, `folderPicker`, `themeBuilder`, `themeBuilderColors`. Three document/tree and two theme browser journeys passed in run 26. Document content, host node labels and theme names remain content. |
| `website-content`, `website-resource-index` | Pricing actions/results, resource counts/metadata/paging, image gallery navigation | Migrated namespaces: `pricingComparison`, `resourceIndex`, `imageGallery`. Three SSR checks and three browser journeys pass (run 26). Testimonials, LogoStrip and TeamSection inherit configured/native direction and retain host text. |
| `search-results`, `help-center`, `product-onboarding*` | Search result/count/paging; help recovery; tour progression/dismissal | Source complete: `searchResults`, `supportContact`, `helpCenter`, `productOnboarding`, `guidedTour`. Four localized help and five existing related browser checks pass (run 24); other family evidence remains with the root integration report. Article text, search queries and tour step copy remain content. |
| `foundations` Tag and AvatarGroup | Removal button names, overflow names and visible counts | Migrated namespaces: `tag`, `avatarGroup`. Whole-message callbacks preserve host names; explicit `removeLabel` and instance labels win. Counts follow the scoped locale. Focused SSR checks cover overrides, rich tag content, Arabic digits and provider-free defaults. |
| `button`, `icon-button`, other `foundations` exports, icons, CSS, hooks with no rendered messages | Host children/accessible labels; decorative assets and layout | No dictionary for host content or style tokens. Audit inherited Spinner/copy/formatting behavior when composed. |
| Registry account/settings/team/avatar/library blocks | Default button/field/region names, headings, validation, counts and recovery messages | Migrated namespaces: `profileSettingsBlock`, `appearanceSettingsBlock`, `teamAdministrationBlock`, `roleSettingsBlock`, `avatarUploadBlock`, `documentLibraryBlock`. Four SSR checks and three browser journeys pass (run 26). Host profiles, roles, filenames and metadata stay unchanged. |
| Registry onboarding/recovery/notification blocks | Step/recovery controls, saved notices, notification names and settings | Migrated namespaces: `onboardingWizard`, `recoveryPage`, `notificationCenter`, `notificationPreferences`. Two SSR checks and three browser journeys pass (run 26). Host step content and notification records stay unchanged. |
| Registry dashboard/record blocks | Reusable headings, edit/filter/status controls, save/retry notices, totals and activity dates | Migrated namespaces: `dashboardBlock`, `recordDetail`, `recordWorkflow`. Three SSR checks and both browser journeys pass (run 26). Product records and schema labels remain consumer content. |
| Registry website forms/layouts and forwarding wrappers | Default submit/recovery names, article navigation and metadata | Migrated namespaces: `websiteContactForm`, `websiteNewsletterForm`, `websiteArticle`; both browser journeys pass (run 26). AuditPage, InvitationPage and WebsiteHeader forward existing localized primitives. Article bodies, host footer content and example domain data remain consumer content. |
| Catalog and admin-starter data / optional React Hook Form integration | Example business fields, headings, server messages and validation schema text | Application-owned content. Translate representative journeys deliberately; do not introduce UI-to-form-library dependencies. |

`selection-controls/useChoiceValidation` now defers reset cleanup to the next task and cancels its timers on unmount. A real pointer reset regression checks that React's `preventDefault()` preserves the native error. Browser tests involving elapsed response timers use `clock.runFor`, since `fastForward` intentionally collapses deadlines and can reorder a later reset task behind an earlier response.

The integrated Chromium run `.artifacts/expansion/localized-browser-18.log` passed all 57 included journeys, covering forms, reset cancellation, native and scoped direction, values, media, tables and existing dialog/navigation behavior. Run 23 passed the two localized chat and four workflow journeys alongside existing chat, board and scheduling checks. The expanded four workflow journeys passed again in `.artifacts/expansion/localized-browser-25.log` after the Gregorian-date, list-label precedence and blank-error fixes.

The full Chromium run `.artifacts/expansion/full-browser-26.log` passed 467 journeys, including the registry, document, theme and shell localization cases, and recorded four failures. The affected checks and related lifecycle cases passed in the 14-test rerun `.artifacts/expansion/browser-26b.log`; the original failure log remains available. Copied registry consumers passed independent Vite and Next production builds, strict types and browser interactions in `.artifacts/expansion/registry-packages-27b.log`. The Tag/AvatarGroup follow-up has separate focused SSR evidence; it was added after those browser builds.

## Adding a maintained namespace

Keep English defaults beside the component and export the message type. Register the namespace with `declare module "./localization.js" { interface KitMessageCatalog { componentName: ComponentMessages } }`, then call `useComponentLabels("componentName", defaults, labels)` during render. Resolve explicit singular props after the dictionary, without destructuring them to English defaults first.

Use message functions for names, counts and plurals. Translate whole sentences so applications can change grammar; do not assemble them from independently translated fragments. Preserve explicit locale and direction overrides. Use `useLocaleDirection()` for native root attributes and an always-mounted `LocaleDirectionProvider` for compound component children; avoid writing the unconditional `useLocale().dir` default over a host’s native inheritance. Store semantic status plus arguments where component state outlives one render. Each family needs focused checks for its own risks, including a provider-free English case, override precedence, and relevant RTL portal or keyboard behavior.
