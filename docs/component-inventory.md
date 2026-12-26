# Component inventory

## Foundations and layout

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| A01 | Typography and prose | Next / Recipe | Heading hierarchy, body, caption, muted text, lists, quotes, inline code, links. |
| A02 | Container and page width | Next / Recipe | Content, reading, form, and full-width layouts using shared widths. |
| A03 | Stack, inline group, responsive grid | Next / Recipe | Consistent spacing, wrapping, alignment, responsive columns. |
| A04 | Separator | Next / UI | Horizontal/vertical rules with decorative or structural semantics. |
| A05 | Card | Next / UI | Header/body/footer/media; outline and elevated treatments only where useful. |
| A06 | Page header and section header | Next / UI | Heading, description, breadcrumb slot, contextual metadata, actions. |
| A07 | Toolbar and action group | Next / UI | Wrapping actions and filters; keyboard toolbar behavior when appropriate. |
| A08 | Aspect ratio and media frame | Follow-up / Recipe | Stable image/video dimensions and predictable fallback space. |
| A09 | Scroll region | Follow-up / UI | Native scrolling, accessible naming, unclipped focus, overflow cues. |
| A10 | Resizable split pane | Optional / UI | Persistent pane sizing, keyboard adjustment, touch behavior, RTL. |
| A11 | Accessibility helpers | Next / Recipe | Visually hidden text, skip links, live-status patterns and consistent accessible names. |
| A12 | Locale and direction | Built / Recipe | Typed LocaleProvider messages, locale formatters, configured/explicit direction and portal propagation. [Localization](./localization.md). |

## Actions and selection controls

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| B01 | Checkbox and checkbox group | Next / UI, Extend | Checked/unchecked/mixed, group label, hint/error, native form values. |
| B02 | Radio group | Next / UI | One-of-many selection, label/description, horizontal/vertical layouts. |
| B03 | Switch | Next / UI | Immediate preference changes with explicit pending/failure behavior. |
| B04 | Toggle and toggle group | Next / UI | Pressed actions, single/multiple selection, accessible names. |
| B05 | Segmented control | Next / UI | Compact view or mode selection; distinguish it from tab navigation. |
| B06 | Button group | Next / UI | Joined or spaced related actions with safe label wrapping. |
| B07 | Split button | Built / UI | Primary action and separately named menu, keyboard/focus, loading and native form behavior. [Control examples](../apps/catalog/src/extra-controls-entries.ts). |
| B08 | Copy action | Next / UI | Copy text/value, confirmed success/failure, stable focus. |
| B09 | Download action | Follow-up / Recipe | Real download links and explicit preparation/progress/error states. |
| B10 | Selection cards | Follow-up / UI | Radio/checkbox card presentation with correct native semantics. |
| B11 | Slider and range slider | Built / UI | Single/range values, non-crossing handles, keyboard/RTL behavior and visible numeric editing. [Sliders](./slider-field.md). |
| B12 | Rating | Optional / UI | Read-only rating and editable rating with labeled values. |

## Form inputs and composition

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| C01 | Fieldset and form section | Next / UI | Group labels, descriptions, required cues, disabled groups. |
| C02 | Form error summary and status | Next / UI | Linked field errors, first-invalid recovery, pending/saved/failed messages. |
| C03 | Search field | Next / UI, Extend | Clear control, search naming, result feedback; reuse field frame. |
| C04 | Password field | Next / UI | Accessible show/hide, autofill, password-manager compatibility. |
| C05 | Number field | Built / UI | Locale-aware parsing, limits, steps, decimal values, empty state. |
| C06 | Currency, percentage, unit fields | Built / Recipe | Explicit unit/currency, precision, display/edit values, validation. |
| C07 | Combobox and autocomplete | Next / UI | Searchable options, custom rows, keyboard selection, clear and no-results states. |
| C08 | MultiSelect | Built / UI | Multiple values, removable selections, count, overflow and clear-all. |
| C09 | Tags/token input | Built / UI | User-created values, validation, duplicate handling, keyboard removal. |
| C10 | OTP/PIN field | Built / UI | One native string field preserves leading zeroes, paste/autofill and native validation/reset. Host owns code verification and expiry. [Example](../apps/catalog/src/extra-controls-entries.ts). |
| C11 | Phone and masked input | Optional / UI | Country context, unambiguous stored value, paste and edit behavior. |
| C12 | Color field and picker | Optional / UI | Text entry, swatches, alpha where needed, token/brand validation. |
| C13 | Inline editable field | Built / UI | Explicit save/cancel, revision conflicts, semantic feedback and focus recovery. [Inline editing](./inline-edit.md). |
| C14 | Repeatable field group | Built / UI | Controlled rows, stable IDs, add/remove cancellation, errors and focus. [Repeatable fields](./repeatable-fields.md). |
| C15 | Form actions and dirty-state recipe | Next / Recipe | Save/cancel/reset, unsaved indication, submission and dismissal recovery. |

## Dates and time

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| D01 | Calendar | Built / UI | Keyboard date navigation, today/selected/unavailable states, locale. |
| D02 | Date field and date picker | Built / UI | Typed entry plus calendar popup; parsing and min/max validation. |
| D03 | Date-range picker | Built / UI | Start/end dates, incomplete selection, presets, invalid ranges. |
| D04 | Time field and time picker | Built / UI | 12/24-hour presentation, minute steps, labeled controls. |
| D05 | Date-time picker | Optional / UI | Compose D02/D04 with an explicit timezone contract. |
| D06 | Month/year picker | Optional / UI | Reporting periods and coarse date selection. |
| D07 | Timezone selector | Optional / UI | Search, IANA identifiers, current offset, daylight-saving context. |
| D08 | Date/number/file-size formatting | Built / Recipe | Locale-aware display; semantic time markup and stable stored values. |

## Navigation and disclosure

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| E01 | Tabs | Next / UI | Underline/pill treatments, panels, keyboard movement, overflow. |
| E02 | Accordion | Next / UI | Single/multiple expansion, meaningful headings, disabled sections. |
| E03 | Collapsible | Next / UI | One disclosure region without unnecessary accordion structure. |
| E04 | Breadcrumbs | Next / UI | Current page, long paths, responsive overflow. |
| E05 | Navbar/navigation menu | Next / UI | Public/app header, active links, mobile menu, brand/action slots. |
| E06 | Pagination | Next / UI, Extend | Standalone list navigation, page ranges, disabled and busy states. |
| E07 | Navigation item/group | Follow-up / UI, Extend | Extract useful shell pieces without duplicating sidebar state. |
| E08 | Steps/step indicator | Built / UI | Current/completed/upcoming/error states and noninteractive progress. |
| E09 | Table of contents/anchor navigation | Follow-up / UI | Document sections, current section, scroll offsets and keyboard links. |
| E10 | Command palette/global search | Built / UI | Commands versus links, groups, shortcuts, empty/loading results. |

## Menus and overlays

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| F01 | DropdownMenu | Next / UI | Actions, disabled/destructive items, separators, check/radio items, submenus. |
| F02 | Popover | Next / UI | Click/focus-open interactive content, dismissal, viewport collision. |
| F03 | AlertDialog/confirmation | Next / UI | Destructive action, explicit cancel, pending/failure and focus recovery. |
| F04 | Sheet/side drawer | Next / UI, Extend | Public side-panel family; reuse modal focus and scroll behavior. |
| F05 | Bottom drawer | Optional / UI | Touch-friendly presentation, keyboard dismissal, safe viewport/keyboard sizing. |
| F06 | Hover card | Follow-up / UI | Supplementary profile/link preview, focus access, usable touch fallback. |
| F07 | Context menu | Optional / UI | Secondary-click actions with a visible keyboard/touch alternative. |
| F08 | Menubar | Optional / UI | Desktop editor commands; keyboard navigation and submenu behavior. |
| F09 | Overlay layering and portal recipe | Follow-up / Recipe | Menus inside dialogs, theme inheritance, scroll locks and nested focus recovery. |

## Feedback and async work

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| G01 | Toast | Next / UI | Queue/limit, dismiss/action, paused timing, accessible announcement, context cleanup. |
| G02 | Progress and meter | Next / UI | Determinate/indeterminate progress and separate bounded measurement semantics. |
| G03 | Banner/announcement bar | Built / UI | Persistent page/app notice, optional action/dismissal, reserved layout space. |
| G04 | Save/submission status | Next / Recipe | Saving, saved, failed, retry and unsaved changes; reuse ActionMessage. |
| G05 | Task progress | Follow-up / UI | Multi-stage work, completed/failed/cancelled outcomes, retry/cancel actions. |
| G06 | Connection/session status | Built / UI | Offline/reconnecting/stale/session-expiring states with recovery. |
| G07 | Loading overlay and local busy region | Follow-up / Recipe | Defined blocking scope, persistent announcements and focus preservation. |
| G08 | Undo feedback | Follow-up / Recipe | Confirmed reversible action, explicit availability window, failure handling. |

## Data display and small content patterns

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| H01 | Avatar and avatar group | Next / UI | Image/initials/fallback, meaningful names, overflow count. |
| H02 | Tag/chip and tag group | Next / UI | Display, removal or selection with distinct semantics; reuse Badge styling. |
| H03 | Description/data list | Next / Recipe | Label/value details, compact/responsive layout, missing values. |
| H04 | List item and rich item row | Next / UI | Leading media, title/description, metadata, trailing actions. |
| H05 | Statistic/KPI | Built / UI | Value, unit, period, comparison and text-based trend. |
| H06 | Timeline/activity item | Built / UI | Actor, action, timestamp, grouped events and pending/error states. |
| H07 | Code block and inline code | Built / UI | Overflow, copy feedback, language labels and long lines; highlighting is off. See [rich chat](./rich-chat.md). |
| H08 | Keyboard shortcut/Kbd | Next / UI | Platform-aware shortcut display and accessible descriptions. |
| H09 | Text overflow/read-more | Follow-up / Recipe | Wrapping first, deliberate truncation, full-content access. |
| H10 | Presence/unread indicator | Built / UI | Text equivalents for state; no color-only meaning. |

## Lists, filtering, and tables

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| I01 | Semantic Table | Next / UI | Caption, header/body/footer, alignment, density, scroll containment. |
| I02 | Filter bar and filter field | Next / UI | Search, facets, sort, reset, apply versus immediate behavior. |
| I03 | Applied filters | Next / UI | Removable chips, count, clear-all, pending/applied feedback. |
| I04 | Sort control | Built / UI | Field and direction, accessible current sort, reusable outside tables. |
| I05 | Bulk action bar | Built / UI, Extend | Selected count, actions, clear, cross-page scope; extract table composition. |
| I06 | Column visibility and display settings | Built / UI, Extend | Hide/show columns, density, useful persistence boundary. |
| I07 | Expanded rows and row details | Built / UI, Extend | Controlled expansion, cancellable detail loading and focus recovery. [Table extensions](./table-expansion.md). |
| I08 | Remote-data table mode | Built / Adapter, Extend | Controlled sorting/filtering/paging, totals, loading and stale responses. |
| I09 | Saved views | Built / UI, Recipe | Validated named views scoped by workspace, user, permissions, table and schema; storage/sharing policy stays with the host. [Saved views](./table-expansion.md#saved-views). |
| I10 | Virtualized list/table | Built / UI, Extend (bounded) | Optional table windowing with row positions, focus/editor retention and Show all rows. Physical-device and assistive-technology checks remain open. [Table extensions](./table-expansion.md). |
| I11 | Editable table/grid | Built / UI, Extend (bounded) | Per-cell InlineEdit with save/cancel and revision conflicts; no batch commit or spreadsheet grid navigation. [Cell editing](./table-expansion.md#cell-editing). |

## Files and media

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| J01 | File input and dropzone | Next / UI | Click/keyboard/drop, multiple files, types/sizes/counts, rejection feedback. |
| J02 | File row and attachment | Next / UI | Name/type/size, open/download/remove, long names, accessible labels. |
| J03 | Upload queue and progress | Built / UI | Per-file pending/uploading/done/error, retry/cancel and duplicates. |
| J04 | Image and thumbnail | Built / UI | Loading/error/alt text, fit/crop presentation and stable dimensions. |
| J05 | Avatar/logo upload | Built / Block | Picker, named preview, replace/remove, undo, save retry/cancel and object URL cleanup. |
| J06 | File preview/lightbox | Built / UI | Raster images and escaped plain text, expired/unavailable states and open/download fallback. |
| J07 | Document list/grid | Built / Block | File rows/cards, folders, scoped selection, filters/sort, remote states and removal recovery. |
| J08 | Image cropper | Optional / Adapter | Crop/zoom/rotate, reset, keyboard alternative, output constraints. |
| J09 | Media player | Optional / Adapter | Native audio/video first; captions, transcript and playback controls as needed. |

## Charts and reporting

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| K01 | Chart frame and series contract | Built / Adapter | Title/description, units, series colors, legend, tooltip, responsive sizing, fallback data. |
| K02 | Line/area chart | Built / Adapter | Time series, missing values, explicit time and aggregation units. |
| K03 | Bar chart | Built / Adapter | Horizontal/vertical, grouped/stacked, long labels, comparison. |
| K04 | Donut/pie chart | Optional / Adapter | Small part-to-whole sets with values in text and a legend. |
| K05 | Sparkline and trend | Optional / Adapter | Small contextual trend with an accessible summary. |
| K06 | Heatmap/scatter and specialist charts | Optional / Adapter | Add only the chart type a real reporting view requires. |
| K07 | Reporting controls and export | Built / Block | Period, comparison, filters, units, export preparation and failure. |

## Authentication and access screens

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| L01 | Auth layout | Built / Block | Compact and split layouts, brand/legal/help slots, responsive content. |
| L02 | Magic-link sign-in | Follow-up / Block | Email, pending/error/sent, resend/change-address recovery. |
| L03 | Verification/callback result | Follow-up / Block | Confirming, success, invalid/expired link, resend and safe continuation. |
| L04 | Invitation acceptance | Built / Block | Invitation details, account mismatch, expired/revoked/accepted states. |
| L05 | MFA challenge and enrollment | Optional / Block | Code entry, setup, recovery, pending/error states under provider policy. |
| L06 | Session expired and reauthentication | Follow-up / Block | Preserve context, explain expiry, safe continuation and sign-out. |
| L07 | Access denied/request access | Follow-up / Block | Clear denial, supported next step, anonymous versus unavailable provider. |
| L08 | Password login and recovery | Built / Block | Add login/reset/change-password together when password auth is supported. |
| L09 | Signup/onboarding entry | Built / Block | Open versus invitation-only policy, verification and duplicate-account recovery. |
| L10 | Social login/passkey/SSO entry | Optional / Block | Only configured methods; provider redirects, cancelled and failed states. |

## Account, organization, and settings

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| M01 | Account menu | Next / UI | Identity, profile/settings links, theme, sign-out and pending feedback. |
| M02 | Workspace/organization switcher | Built / UI | Current context, search, unavailable contexts, switching feedback. |
| M03 | Settings layout and section | Built / Block | Navigation, grouped fields, save behavior, deep links and mobile layout. |
| M04 | Profile settings | Built / Block | Name, email, avatar, validation and save recovery. |
| M05 | Appearance/language preferences | Built / Block | Theme/mode, density and locale; compose existing token options. |
| M06 | Notification preferences | Built / Block | Per-channel/category preferences, pending and failed saves. |
| M07 | Members and invitations | Built / Block | Member list, invite/resend/revoke, pending/expired and action feedback. |
| M08 | Role/capability editor | Built / Block | Application-defined grants, read-only/denied states and confirmation. |
| M09 | Security and active sessions | Optional / Block | MFA, sessions/devices, revoke and reauthentication requirements. |
| M10 | API keys and connected integrations | Optional / Block | Create/revoke/reconnect, one-time secret reveal, provider status. |
| M11 | Danger zone/account deletion | Follow-up / Block | Specific consequence, explicit confirmation, pending/error and recovery. |

## Chat and AI extensions

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| N01 | Rich message rendering | Built / Adapter, Extend | Opt-in Markdown, code, links and tables with a fixed safe content boundary. See [rich chat](./rich-chat.md). |
| N02 | Message attachments | Built / UI, Extend | Upload/preview/remove, progress and per-file recovery through the existing upload queue. |
| N03 | Sources and citations | Built / UI, Extend | Source title, validated link, keyboard preview and unavailable states. |
| N04 | Task/tool status and confirmation | Optional / UI, Extend | Queued/running/failed/completed actions and explicit approval where required. |
| N05 | Model/context selectors | Optional / UI, Extend | Host-provided choices, unavailable options and context limits. |
| N06 | Message feedback and editing | Optional / UI, Extend | Rating/report, edit/resend and branching policy supplied by the host. |
| N07 | Conversation management | Follow-up / UI, Extend | Rename/archive/delete, search recovery, confirmed destructive actions. |

## Application page blocks

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| O01 | Dashboard/overview | Built / Block | Page header, useful summaries, activity, optional chart and data section. |
| O02 | List/index page | Next / Block | Header/actions, filters, table/list, pagination and recovery states. |
| O03 | Record detail page | Built / Block | Summary, description list, tabs, activity and contextual actions. |
| O04 | Create/edit page | Next / Block | Sections, validation, save/cancel, pending/error, unsaved changes. |
| O05 | Detail drawer/master-detail | Follow-up / Block | List context, selected record, focus/URL boundary and narrow-screen flow. |
| O06 | Onboarding/wizard | Built / Block | Steps, per-step validation, back/forward, review, draft recovery. |
| O07 | Search results page | Follow-up / Block | Query, facets, counts, result rows, no-results and unavailable search. |
| O08 | Notification center | Built / Block | Unread/read, groups, actions, pagination and empty/error states. |
| O09 | Activity/audit viewer | Built / Block | Event filters, actors, timestamps, details and export; no audit storage engine. |
| O10 | Help/support page | Follow-up / Block | Search, FAQ, contact/support entry and documented availability. |
| O11 | Error/access/offline pages | Next / Block | 404, unavailable/500, denied, offline and maintenance with useful recovery. |
| O12 | Import/export workflow | Optional / Block | File selection, mapping, preview, validation results, progress and retry. |

## Website and marketing blocks

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| P01 | Website header and footer | Built / Block | Public navigation, mobile menu, legal/contact and locale links. |
| P02 | Hero and introduction | Built / Block | Text-first and media-led layouts, clear action, restrained hierarchy. |
| P03 | Feature/service sections | Built / Block | List/grid, alternating text/media and comparison structures. |
| P04 | Call-to-action section | Built / Block | One primary next step and optional secondary link. |
| P05 | FAQ section | Built / Block | Compose Accordion with appropriate heading structure. |
| P06 | Contact/inquiry and newsletter forms | Built / Block | Required/optional fields, consent where relevant, sent/error recovery. |
| P07 | Pricing/comparison section | Optional / Block | Plans, billing period, features and actual project terms. |
| P08 | Testimonials/logo strip | Optional / Block | Supplied, approved evidence and usable long names/quotes. |
| P09 | Team/about section | Follow-up / Block | People, roles, accessible portraits and project content. |
| P10 | Article/documentation layout | Built / Block | Prose, metadata, contents, code/media and related content. |
| P11 | Article/resource/case-study index | Follow-up / Block | Filters, category/date/author metadata and pagination. |
| P12 | Gallery/carousel | Optional / Block | Native grid first; explicit controls and accessible motion if sliding is needed. |
| P13 | Legal and consent-preference layouts | Optional / Block | Application-provided text/preferences and provider integration boundary. |

## Specialist candidates

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| Q01 | Rich text editor | Optional / Adapter | Toolbar, document schema, paste/content validation and serialization. |
| Q02 | Markdown/code/JSON editor | Optional / Adapter | Appropriate engine, keyboard access, validation and preview/diff as needed. |
| Q03 | Tree view/navigation tree | Optional / UI | Expansion, selection, keyboard model, asynchronous children. |
| Q04 | Tree select/cascader | Optional / UI | Hierarchical selection with path display and field feedback. |
| Q05 | Scheduler/agenda | Optional / Adapter | Day/week/month/agenda, timezone, event editing and recurrence policy. |
| Q06 | Kanban board | Optional / Adapter | Columns/cards, keyboard move actions, persistence and concurrent edits. |
| Q07 | Reorderable list/drag and drop | Optional / UI | Visible move alternatives, announcements and saved-order feedback. |
| Q08 | Guided tour/checklist | Optional / Block | Dismiss/resume, stable targets, focus and progress persistence. |
| Q09 | Command terminal/log viewer | Optional / Adapter | Streaming lines, filtering, copy/download, safe rendering and controlled scroll. |
| Q10 | QR code and scanning UI | Optional / Adapter | Text/link alternative, expiry, camera permissions only for scanning. |
| Q11 | Billing/subscription pages | Optional / Block | Provider-owned prices/status, invoices, plan changes and failed payment states. |
| Q12 | Map/address/location picker | Optional / Adapter | Search/list alternative, provider boundary, explicit location precision. |

## Framework, provider, and distribution work

| ID | Family | When / delivery | Scope |
| --- | --- | --- | --- |
| R01 | Supabase/Next auth integration | Built / Adapter | Bounded password/PKCE adapter, server/client boundaries, safe return paths, sign-out, session recovery and application eligibility. See [auth adapter](./auth-adapter.md) for verified scope and exclusions. |
| R02 | Private upload integration | Built / Adapter (example) | Authenticated prepare/upload/finalize, server validation, authorized download and orphan cleanup in the optional local Supabase host. [Durable workspace](./durable-workspace.md). |
| R03 | Router bindings | Follow-up / Adapter | Thin Next/router links, active destinations and navigation recovery. |
| R04 | Form-state/validation examples | Built / Adapter (example) | React Hook Form/Zod registration, choices, repeatable rows, async save, server errors and reset. [Form integration](./form-integration.md). |
| R05 | Editable block registry | Built / Adapter | 23 editable blocks: dependency/source metadata, safe local installation, owned edits and upgrade comparison. See [registry](./block-registry.md). |
| R06 | Starters | Built / Block (bounded) | Runnable Next admin: dashboard, records, settings, team, notifications, documents and auth. Generic Vite consumption is verified; separate Vite/website starters remain follow-up. See [starter](./admin-starter.md). |
| R07 | Theme/brand configuration tooling | Built / UI, Adapter | Validated brand drafts, light/dark previews, contrast diagnostics, imports and JSON/CSS export. [ThemeBuilder](./theme-builder.md). |
