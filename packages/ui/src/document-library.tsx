"use client";

import { useCallback, useLayoutEffect, useRef, type ReactNode } from "react";
import { Button } from "./button.js";
import { classes } from "./classes.js";
import { DataTable, type DataTableColumn } from "./data-table.js";
import { FileRow } from "./data-workflows.js";
import { EmptyState, Spinner } from "./feedback.js";
import { SearchField } from "./form-controls.js";
import { IconButton } from "./icon-button.js";
import { EyeIcon, FolderIcon, LayoutGridIcon, ListIcon } from "./icons.js";
import { FilePreview, mediaFileTypeLabel, type MediaFile } from "./media-preview.js";
import { Breadcrumbs, Pagination } from "./navigation.js";
import { useRemoteTable, useTableSelection, type DataTableQuery, type RemoteTableLoadContext, type RemoteTableResult } from "./remote-table.js";
import { Checkbox, SegmentedControl } from "./selection-controls.js";
import { SelectField } from "./select.js";
import { BulkActionBar, SortControl } from "./table-controls.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection, type KitDirection } from "./localization.js";

export interface DocumentLibraryLabels {
  root: string; name: string; size: string; actions: string; folder: string; fileType: (mimeType: string) => string;
  library: string; folders: string; controls: string; search: string; searchPlaceholder: string; view: string; list: string; grid: string;
  show: string; all: string; files: string; folderFilter: string; sort: string; documents: string; scope: string;
  remove: string; clear: string; selectAll: string; select: (name: string) => string; openFolder: (name: string) => string; preview: (name: string) => string;
  empty: string; noMatches: string; emptyDescription: string; noMatchesDescription: string;
  loading: string; loadingFiles: string; loadingLabel: string; unavailable: string; updating: string; retryHint: string; failed: string; retry: string; pages: string;
  status: (total: number, selected: number, locale: string) => string;
  count: (total: number, filtered: boolean, locale: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { documentLibrary: DocumentLibraryLabels } }
const documentLabels: DocumentLibraryLabels = {
  root: "All documents", name: "Name", size: "File size", actions: "Actions", folder: "Folder", fileType: mediaFileTypeLabel,
  library: "Document library", folders: "Document folders", controls: "Document controls", search: "Search documents", searchPlaceholder: "Search by filename…", view: "Document view", list: "List", grid: "Grid",
  show: "Show", all: "All items", files: "Files", folderFilter: "Folders", sort: "Sort documents", documents: "Documents", scope: "Selected items in this folder and filter, across pages",
  remove: "Remove selected", clear: "Clear filters", selectAll: "Select all items on this page", select: name => `Select ${name}`, openFolder: name => `Open folder ${name}`, preview: name => `Preview ${name}`,
  empty: "This folder is empty", noMatches: "No matching documents", emptyDescription: "Upload files or choose another folder.", noMatchesDescription: "Try another name or show all file types.",
  loading: "Loading documents…", loadingFiles: "Loading your files…", loadingLabel: "Loading documents", unavailable: "Documents unavailable", updating: "Updating documents…", retryHint: "Refresh to try again", failed: "Documents could not be loaded", retry: "Try again", pages: "Document pages",
  status: (total, selected, locale) => `${total.toLocaleString(locale)} ${total === 1 ? "item" : "items"} · ${selected.toLocaleString(locale)} selected`,
  count: (total, filtered, locale) => `${total.toLocaleString(locale)} ${total === 1 ? "item" : "items"}${filtered ? total === 1 ? " matches your filters" : " match your filters" : " in this folder"}`,
};

export interface DocumentFolder { id: string; name: string; kind: "folder" }
export interface DocumentFile extends MediaFile { kind: "file"; sizeBytes?: number }
export type DocumentEntry = DocumentFolder | DocumentFile;
export type DocumentKindFilter = "all" | "files" | "folders";
export interface DocumentLibraryQuery extends DataTableQuery { folderId: string | null; kind: DocumentKindFilter }
export type DocumentLibraryLoad = (query: DocumentLibraryQuery, context: RemoteTableLoadContext) => Promise<RemoteTableResult<DocumentEntry>>;
export interface DocumentRequestLabels { invalidIds: string }
declare module "./localization.js" { interface KitMessageCatalog { documentRequest: DocumentRequestLabels } }
const requestLabels: DocumentRequestLabels = { invalidIds: "Documents must have unique, non-empty IDs." };
class DocumentValidationError extends Error {}

export interface UseDocumentLibraryOptions {
  /** Include account, workspace and permission revision in this key. */
  scopeKey: string;
  query: DocumentLibraryQuery;
  /** Memoize this callback and validate the application's response at its boundary. */
  load: DocumentLibraryLoad;
  labels?: Partial<DocumentRequestLabels>;
}

/** Reuses the remote table's abort and lifetime guards; IDs survive sort/page changes. */
export function useDocumentLibrary({ scopeKey, query, load, labels: overrides }: UseDocumentLibraryOptions) {
  const labels = useComponentLabels("documentRequest", requestLabels, overrides);
  const { folderId, kind } = query;
  const contextKey = JSON.stringify([scopeKey, folderId, kind]);
  const pageLoader = useCallback(async (page: DataTableQuery, context: RemoteTableLoadContext) => {
    const result = await load({ ...page, folderId, kind }, context);
    const ids = new Set<string>();
    for (const entry of result.data) {
      if (!entry.id || ids.has(entry.id)) throw new DocumentValidationError(requestLabels.invalidIds);
      ids.add(entry.id);
    }
    return result;
  }, [load, folderId, kind]);
  const result = useRemoteTable({ query, contextKey, load: pageLoader, getErrorMessage: error => error instanceof DocumentValidationError ? labels.invalidIds : undefined });
  const selection = useTableSelection(JSON.stringify([contextKey, query.search]));
  return { ...result, selection };
}

export interface DocumentLibraryProps {
  entries: readonly DocumentEntry[];
  total: number;
  query: DocumentLibraryQuery;
  onQueryChange: (query: DocumentLibraryQuery) => void;
  /** Ancestors from the first folder beneath the root to the current folder. */
  path: readonly DocumentFolder[];
  onNavigate: (path: readonly DocumentFolder[]) => void;
  view: "list" | "grid";
  onViewChange: (view: "list" | "grid") => void;
  selection: { selectedIds: readonly string[]; onSelectionChange: (ids: readonly string[]) => void };
  onPreview: (file: DocumentFile, trigger: HTMLButtonElement) => void;
  onRemove?: (ids: readonly string[]) => void;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  actions?: ReactNode;
  rootLabel?: string;
  className?: string;
  labels?: Partial<DocumentLibraryLabels>;
  dir?: KitDirection;
}

export function DocumentLibrary({ entries, total, query, onQueryChange, path, onNavigate, view, onViewChange, selection, onPreview, onRemove, loading = false, error, onRetry, actions, rootLabel, className, labels: overrides, dir }: DocumentLibraryProps) {
  const labels = useComponentLabels("documentLibrary", documentLabels, overrides);
  const { locale } = useLocale();
  const inheritedDirection = useLocaleDirection();
  const root = rootLabel ?? labels.root;
  const sortFields = [{ id: "name", label: labels.name }, { id: "size", label: labels.size }];
  function entryType(entry: DocumentEntry) { return entry.kind === "folder" ? labels.folder : labels.fileType(entry.mimeType); }
  const search = useRef<HTMLInputElement>(null);
  const gridStatus = useRef<HTMLParagraphElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const gridFocus = useRef<HTMLElement | null>(null);
  const unavailable = loading || Boolean(error);
  const pageCount = Math.ceil(total / query.pageSize);
  const lastPage = Math.max(0, pageCount - 1);
  const resetPending = !unavailable && query.pageIndex > lastPage;
  useLayoutEffect(() => {
    if (view === "grid" && resetPending) onQueryChange({ ...query, pageIndex: lastPage });
  }, [view, resetPending, onQueryChange, query, lastPage]);
  useLayoutEffect(() => {
    const previous = gridFocus.current;
    if (view !== "grid" || !previous || (!unavailable && !resetPending)) return;
    if ((!previous.isConnected || previous.matches(":disabled")) && (document.activeElement === document.body || document.activeElement === previous)) gridStatus.current?.focus();
  }, [view, unavailable, resetPending]);
  function update(patch: Partial<DocumentLibraryQuery>) { onQueryChange({ ...query, ...patch, pageIndex: 0 }); }
  function navigate(next: readonly DocumentFolder[]) { search.current?.focus(); onNavigate(next); }
  function resetFilters() { search.current?.focus(); update({ search: "", kind: "all" }); }
  const removeAction = onRemove ? <Button size="sm" variant="outline" disabled={unavailable} onClick={() => onRemove(selection.selectedIds)}>{labels.remove}</Button> : null;
  function openButton(entry: DocumentEntry) {
    const label = entry.kind === "folder" ? labels.openFolder(entry.name) : labels.preview(entry.name);
    const icon = entry.kind === "folder" ? <FolderIcon size="sm" /> : <EyeIcon size="sm" />;
    return <IconButton size="sm" variant="ghost" className="pk-document-open" label={label}
      onClick={event => { if (entry.kind === "folder") navigate([...path, entry]); else onPreview(entry, event.currentTarget); }}>
      {icon}
    </IconButton>;
  }
  const columns: readonly DataTableColumn<DocumentEntry>[] = [
    { id: "name", header: labels.name, accessor: entry => entry.name, hideable: false, cell: entry => <ul className="pk-document-file-row" data-kind={entry.kind}><FileRow name={entry.name} fileType={entryType(entry)} {...(entry.kind === "file" && entry.sizeBytes !== undefined ? { sizeBytes: entry.sizeBytes } : {})} preview={entry.kind === "folder" ? <FolderIcon /> : undefined} /></ul> },
    { id: "actions", header: labels.actions, accessor: () => "", align: "end", sortable: false, searchable: false, cell: entry => openButton(entry) },
  ];
  const filtered = query.search !== "" || query.kind !== "all";
  const emptyTitle = filtered ? labels.noMatches : labels.empty;
  const emptyDescription = filtered ? labels.noMatchesDescription : labels.emptyDescription;
  const status = loading ? labels.loading : error ? labels.unavailable : resetPending ? labels.updating : labels.status(total, selection.selectedIds.length, locale);
  const pageIds = entries.map(entry => entry.id);
  const allSelected = pageIds.length > 0 && pageIds.every(id => selection.selectedIds.includes(id));
  const someSelected = pageIds.some(id => selection.selectedIds.includes(id));
  return <LocaleDirectionProvider dir={dir}><section dir={dir ?? inheritedDirection} className={classes("pk-document-library", className)} aria-label={labels.library}>
    {path.length ? <Breadcrumbs label={labels.folders} items={[{ id: "root:", label: root, href: "#documents-root" }, ...path.map((folder, index) => ({ id: `folder:${folder.id}`, label: folder.name, href: `#documents-path-${index}` }))]} renderLink={({ children, href }) => <button type="button" className="pk-breadcrumb-link pk-document-crumb" onClick={() => navigate(href === "#documents-root" ? [] : path.slice(0, Number(href.split("-").at(-1)) + 1))}>{children}</button>} /> : null}
    <header className="pk-document-header">
      <div className="pk-document-heading"><span className="pk-document-heading-icon" aria-hidden="true"><FolderIcon /></span><div><h3>{path.at(-1)?.name ?? root}</h3><p>{loading ? labels.loadingFiles : error ? labels.retryHint : labels.count(total, filtered, locale)}</p></div></div>
      {actions ? <div className="pk-document-header-actions">{actions}</div> : null}
    </header>
    <div className="pk-document-toolbar" role="group" aria-label={labels.controls}>
      <div className="pk-document-toolbar-primary"><SearchField ref={search} label={labels.search} placeholder={labels.searchPlaceholder} value={query.search} onValueChange={value => update({ search: value })} />
        <SegmentedControl label={labels.view} value={view} onValueChange={next => { if (next === "list" || next === "grid") onViewChange(next); }} options={[{ value: "list", label: <span className="pk-document-view-label"><ListIcon size="sm" aria-hidden="true" />{labels.list}</span> }, { value: "grid", label: <span className="pk-document-view-label"><LayoutGridIcon size="sm" aria-hidden="true" />{labels.grid}</span> }]} />
      </div>
      <div className="pk-document-toolbar-secondary"><SelectField label={labels.show} value={query.kind} options={[{ value: "all", label: labels.all }, { value: "files", label: labels.files }, { value: "folders", label: labels.folderFilter }]} onValueChange={kind => { if (kind === "all" || kind === "files" || kind === "folders") update({ kind }); }} />
        <SortControl label={labels.sort} fields={sortFields} value={query.sort} onValueChange={sort => update({ sort })} />
      </div>
    </div>
    {view === "list" ? <DataTable data={entries} columns={columns} getRowId={entry => entry.id} caption={labels.documents} searchable={false}
      onClearSearch={() => { search.current?.focus(); update({ search: "" }); }}
      remote={{ query, total, onQueryChange: next => onQueryChange({ ...query, ...next }) }} loading={loading} error={error} {...(onRetry ? { onRetry } : {})}
      selection={{ ...selection, getRowLabel: entry => entry.name, scopeLabel: labels.scope, actions: removeAction }}
      pageSizeOptions={[6, 12, 24]} emptyTitle={emptyTitle} emptyDescription={emptyDescription}
      emptyAction={filtered ? <Button variant="outline" onClick={resetFilters}>{labels.clear}</Button> : null} />
      : <div ref={grid} className="pk-document-grid-region" onFocusCapture={event => { gridFocus.current = event.target; }} onBlurCapture={event => {
        if (event.relatedTarget !== null) gridFocus.current = null;
        else {
          const previous = gridFocus.current;
          queueMicrotask(() => {
            if (gridFocus.current === previous && previous?.isConnected && previous.ownerDocument.activeElement !== previous) gridFocus.current = null;
          });
        }
      }}>
        <BulkActionBar count={selection.selectedIds.length} scopeLabel={labels.scope} disabled={unavailable} onClear={() => { gridStatus.current?.focus(); selection.onSelectionChange([]); }}>{removeAction}</BulkActionBar>
        <p ref={gridStatus} tabIndex={-1} className="pk-document-status" role="status">{status}</p>
        {unavailable || resetPending ? <div className="pk-document-state">{error ? <div role="alert"><EmptyState title={labels.failed} description={error} action={onRetry ? <Button variant="outline" onClick={onRetry}>{labels.retry}</Button> : null} /></div> : <Spinner label={labels.loadingLabel} />}</div>
          : entries.length === 0 ? <EmptyState title={emptyTitle} description={emptyDescription} action={filtered ? <Button variant="outline" onClick={resetFilters}>{labels.clear}</Button> : null} />
            : <><Checkbox label={labels.selectAll} checked={allSelected ? true : someSelected ? "indeterminate" : false} onCheckedChange={checked => selection.onSelectionChange(checked === true ? [...new Set([...selection.selectedIds, ...pageIds])] : selection.selectedIds.filter(id => !pageIds.includes(id)))} />
              <ul className="pk-document-grid" aria-label={labels.documents}>{entries.map(entry => <li key={entry.id} className="pk-document-card" data-kind={entry.kind} data-selected={selection.selectedIds.includes(entry.id) || undefined}>
                <div className="pk-document-card-selection"><Checkbox aria-label={labels.select(entry.name)} checked={selection.selectedIds.includes(entry.id)} onCheckedChange={checked => selection.onSelectionChange(checked === true ? [...selection.selectedIds, entry.id] : selection.selectedIds.filter(id => id !== entry.id))} /></div>
                {entry.kind === "file" ? <FilePreview file={entry} variant="thumbnail" className="pk-document-card-preview" /> : <div className="pk-document-folder-preview" aria-hidden="true"><FolderIcon /><span>{labels.folder}</span></div>}
                <div className="pk-document-card-body"><ul className="pk-document-file-row" data-kind={entry.kind}><FileRow name={entry.name} fileType={entryType(entry)} {...(entry.kind === "file" && entry.sizeBytes !== undefined ? { sizeBytes: entry.sizeBytes } : {})} preview={entry.kind === "folder" ? <FolderIcon /> : undefined} /></ul>
                  {openButton(entry)}
                </div>
              </li>)}</ul></>}
        <Pagination page={query.pageIndex + 1} pageCount={pageCount} busy={unavailable || resetPending} onPageChange={page => onQueryChange({ ...query, pageIndex: page - 1 })} label={labels.pages} />
      </div>}
  </section></LocaleDirectionProvider>;
}
