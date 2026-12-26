# Table extensions

`DataTable` composes controlled row expansion, per-cell `InlineEdit`, saved views and optional windowed rendering. The catalog routes `expanded-table-rows`, `saved-table-views`, `editable-table` and `virtualized-table` share one remote directory with 1,200 records. Each entry includes a complete copied example using the public package.

## Identity and query ownership

Use a stable `getRowId` and give enhanced tables a `contextKey` containing the workspace, user/permission boundary and filter scope. Changing it discards editors, detail requests, focus pins and measured row heights. It also returns rendering to its initial windowed mode. Reused row IDs do not identify the same record across workspaces.

`useTableSelection(scopeKey)` and `useTableExpansion(scopeKey)` clear their controlled IDs synchronously when that scope changes. Include search and external filters when those changes invalidate selection or expansion. Sort and page changes can retain explicit selected IDs; the header checkbox selects the complete loaded page, including unmounted rows. The application must authorize those IDs again before applying a bulk action.

Remote mode keeps the existing contract: the host supplies an already filtered, sorted and paginated page, its exact total, and a single controlled query. The table never processes that page again. Use `useRemoteTable` with a stable loader and a scope containing authorization and external filters. Loading and errors hide old rows and totals; search remains available. Query changes can remove an editor, which cancels its local request and discards its draft.

## Expanded rows

Pass `expansion={{ expandedIds, onExpandedChange, renderDetails }}`. Optional `canExpand`, `getRowLabel`, `columnLabel`, `toggleLabel` and `detailsLabel` control availability and accessible names. The disclosure has `aria-expanded` and controls a named region. Closing details from its own action returns focus to the disclosure. Removing a focused row or column recovers focus to the table's scroll region when the document would otherwise lose it.

`TableRowDetails` accepts a `contextKey`, a stable `load({ signal })` callback and a render function. Put record ID, revision and authorization scope in the key. It shows loading, generic failure and retry states. Collapse, unmount or a changed key aborts the request; a completion from an obsolete request is ignored even if the loader ignores cancellation. Changing the loader also hides its old result. Detail state is local to its mounted row. Re-entering a window can reload previously expanded details; host caching belongs outside this helper.

## Cell editing

Render `EditableTableCell` in a column's `cell` callback and supply `columnId`, a specific `label`, controlled `value`/`revision`, `onSave` and `onCommit`. A `DataTable` with `contextKey`, expansion or virtualization supplies row scope automatically. Outside such a table, pass the cell's explicit `contextKey`.

The cell inherits the [InlineEdit contract](./inline-edit.md): explicit save/cancel, local validation, cancellation, IME protection, scoped Escape handling, native form/reset behavior and focus recovery. `onSave` receives the baseline revision and abort signal. Return `saved`, `error` or `conflict`; publish an accepted snapshot synchronously in `onCommit`. Same-context remote updates preserve the draft and require **Use latest value** before another save. A failed request leaves the draft available for retry. A table row with an open editor remains mounted while scrolling, even after focus moves to another control.

Saves are independent per cell. There is no batch commit, automatic save on blur or grid arrow-key editing model. Cancel aborts the local request and rejects its completion; it cannot undo a write already accepted by a server. The application must enforce authorization and revision matching at the write boundary and refetch after an ambiguous network result. Hiding the column or leaving the row's page discards its editor. Disable or make a cell read-only when permissions change; also change the enclosing scope for a different authorization boundary.

## Saved views

`useSavedTableViews({ scope, policy, storage? })` supplies a controller for `SavedTableViews`. A scope has five required strings: `workspaceId`, `userId`, `permissionKey`, `tableId` and `schemaKey`. Every field appears in the storage key and is validated again in the saved envelope. Change `schemaKey` when a table schema changes. Version 1 has no implicit migration.

The policy lists known columns, required columns, sortable IDs, supported page sizes and optional discrete filter definitions. Each view stores a trimmed name, stable ID, update timestamp and one complete state:

```ts
interface SavedTableViewState {
  search: string;
  sort: { id: string; direction: "asc" | "desc" } | null;
  hiddenColumnIds: string[];
  density: "default" | "compact";
  pageSize: number;
  filters: Record<string, string[]>;
}
```

Zod validates the entire envelope. Unknown properties, unsupported versions, stale IDs, hidden required/final columns, unknown filter values, invalid page sizes, duplicate IDs/names and oversized payloads fail restoration. There is no partial restoration of a different query. Up to 50 named views are supported. Names contain 1–80 characters and are unique without regard to case.

The component supports create, update, rename, delete and explicit reapplication of the selected view. Selecting or applying a view calls `onApply` once with all state and `pageIndex: 0`. Store query, columns, density and filters together and update them in that one transaction. Do not hydrate separate pieces through effects. Saved views do not contain selected rows, expanded IDs, cell drafts or a current page index.

The default `localTableViewStorage` reads browser storage after mount and subscribes to storage events from other tabs. Mutations re-read before writing so they incorporate the latest stored list. It offers same-browser persistence, with last-write-wins behavior if independent tabs write simultaneously; it is not a shared transactional service. A custom synchronous adapter implements `getItem`, `setItem`, `removeItem` and optionally `subscribe`. Keep it stable. For a server service, own its asynchronous persistence in the host and provide loaded state through a suitable adapter or your own controls.

Malformed or stale storage remains untouched until the user explicitly discards it. Read failures expose retry. Write/quota failures report an error and keep the previously persisted list; the UI does not claim a successful save. Local search strings and filter values are persisted, so use an application storage policy appropriate for those values. Workspace and permission namespacing prevents accidental restoration across scopes; it does not replace authorization or encrypt browser storage.

Built-in strings use the `dataTable`, `tableExpansion`, `tableRowDetails`, `tableWindow`, `savedTableViews`, `sortControl`, `bulkActionBar`, `columnSettings` and `remoteTable` locale namespaces or per-instance overrides. Existing named props such as `searchLabel`, `columnLabel` and `label` retain precedence. Counts, numeric primitive cells and page-size labels use the provider's locale. Range/count callbacks receive numeric values and the locale so the host can implement pluralization. Keep identifiers as string accessors when grouping is inappropriate.

Saved-view notices and internal remote failures retain semantic state and retranslate when the provider changes; a language change does not reload data or discard drafts. Loader-provided `Error.message` text remains application-owned. Native DOM direction keeps inheriting when there is no configured provider. Explicit table/control direction scopes descendants and portals through a stable provider; changing it preserves mounted editors. The catalog includes German count formatting, translated existing notices/errors, Arabic direction and a nested LTR table override. Its dictionaries illustrate application-owned copy rather than providing a complete language pack.

## Windowing and accessibility

Pass `virtualization={{ height?, estimatedRowHeight?, overscan?, labels? }}`. The default viewport holds roughly ten default token-height rows; `height` is a maximum in CSS pixels. Row groups are measured with `ResizeObserver`, including variable detail content. Estimated gaps are refined as records mount. Overscan defaults to three records and is bounded at 100. Focused rows and rows with open editors remain mounted in document order. Opening many editors deliberately increases the number of mounted rows.

The markup remains a native table with independently focusable controls. It does not claim `role="grid"` or implement spreadsheet keyboard navigation. WAI-ARIA's [table pattern](https://www.w3.org/WAI/ARIA/apg/patterns/table/) distinguishes this interaction model from a grid.

`aria-rowcount` describes the logical current page: one header row, every record row, and one extra row per expanded detail. Every exposed row has a matching, increasing `aria-rowindex`. Spacer groups are hidden from the accessibility tree. The footer separately reports the exact dataset total and page range. These distinct counts avoid inventing unknown detail-row positions on unloaded pages. The indexing follows the [WAI-ARIA table property guidance](https://www.w3.org/WAI/ARIA/apg/practices/grid-and-table-properties/).

**Go to row on this page** mounts, scrolls to and focuses the requested record. Tab then reaches that row's native controls. **Show all rows on this page** mounts the complete loaded page for browser Find, printing or screen-reader browse navigation; it keeps local editors intact. This remains page-based: use pagination to reach records outside the loaded page. The row-navigation input is detached from surrounding forms so an out-of-range navigation value cannot block form submission.

Unmounted rows are unavailable to screen-reader browse mode and browser Find. Tab alone cannot reach controls in an unmounted row. Row navigation and the complete-page alternative are therefore part of the virtualization API, not optional hidden shortcuts. Automated DOM/ARIA and keyboard checks do not establish compatibility with every screen reader. Manual VoiceOver/Safari and NVDA/Firefox checks remain required evidence before claiming that support.

## Verification

Focused model tests cover strict storage/scope validation, immutable CRUD and variable-height window positions with retained rows. Browser journeys cover detail retry and collapse focus, existing remote selection/sorting/column behavior, unmounted-row keyboard navigation, offscreen drafts, full-page accessible content, save failure/conflict, obsolete scope responses, view CRUD/reload, and invalid/quota storage. A packed-consumer fixture combines the public table, editor, saved-view and windowing APIs.
