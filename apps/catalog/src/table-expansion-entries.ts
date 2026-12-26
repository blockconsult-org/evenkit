import type { CatalogEntry } from "./catalog-types.js";

const usage = `"use client";

import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { useCallback, useState } from "react";
import {
  Button, DataTable, EditableTableCell, SavedTableViews, TableRowDetails,
  useRemoteTable, useSavedTableViews, useTableExpansion, useTableSelection,
  type DataTableQuery, type InlineEditSaveContext, type InlineEditSaveResult,
  type InlineEditSnapshot, type RemoteTableResult, type SavedTableViewState,
} from "@evenkit/ui";

interface Project { id: string; name: string; owner: string; revision: number }
interface ProjectDirectoryProps {
  workspaceId: string;
  userId: string;
  permissionKey: string;
  canEdit: boolean;
  load: (query: DataTableQuery, context: { signal: AbortSignal }) => Promise<RemoteTableResult<Project>>;
  saveOwner: (id: string, value: string, context: InlineEditSaveContext) => Promise<InlineEditSaveResult>;
  loadDetails: (id: string, revision: number, context: { signal: AbortSignal }) => Promise<string>;
}
const policy = { columnIds: ["name", "owner"], requiredColumnIds: ["name"], sortIds: ["name", "owner"], pageSizes: [25, 200] };

export function ProjectDirectory(props: ProjectDirectoryProps) {
  // This boundary cancels cell/detail requests and clears local snapshots when authorization changes.
  return <DirectorySession key={JSON.stringify([props.workspaceId, props.userId, props.permissionKey])} {...props} />;
}
function DirectorySession({ workspaceId, userId, permissionKey, canEdit, load, saveOwner, loadDetails }: ProjectDirectoryProps) {
  const [state, setState] = useState<SavedTableViewState & { pageIndex: number }>({
    pageIndex: 0, pageSize: 200, search: "", sort: null, filters: {}, hiddenColumnIds: [], density: "default",
  });
  const [snapshots, setSnapshots] = useState<Record<string, InlineEditSnapshot>>({});
  const { pageIndex, pageSize, search, sort, filters, hiddenColumnIds, density } = state;
  const query = { pageIndex, pageSize, search, sort };
  const scope = JSON.stringify([workspaceId, userId, permissionKey, search]);
  const result = useRemoteTable({ query, contextKey: scope, load });
  const selection = useTableSelection(scope);
  const expansion = useTableExpansion(scope);
  const views = useSavedTableViews({ scope: { workspaceId, userId, permissionKey, tableId: "projects", schemaKey: "1" }, policy });
  return <>
    <SavedTableViews controller={views} value={{ pageSize, search, sort, filters, hiddenColumnIds, density }} onApply={setState} />
    <DataTable caption="Projects" data={result.data} getRowId={row => row.id} contextKey={scope} density={density} hiddenColumnIds={hiddenColumnIds}
      remote={{ query, total: result.total, onQueryChange: next => setState(current => ({ ...current, ...next })) }}
      loading={result.loading} error={result.error} onRetry={result.retry} pageSizeOptions={policy.pageSizes}
      selection={{ ...selection, getRowLabel: row => row.name, scopeLabel: "Explicit IDs across pages of this search" }}
      expansion={{ ...expansion, getRowLabel: row => row.name, renderDetails: (row, { collapse }) => <Details row={row} scope={scope} load={loadDetails} collapse={collapse} /> }}
      virtualization={{ height: 440 }} columns={[
        { id: "name", header: "Project", accessor: row => row.name, hideable: false },
        { id: "owner", header: "Owner", accessor: row => row.owner, cell: row => {
          const local = snapshots[row.id];
          // Monotonic numeric revisions let a fresh remote row supersede a local accepted save.
          const saved = local && Number(local.revision) >= row.revision ? local : { value: row.owner, revision: row.revision };
          return <EditableTableCell columnId="owner" label={"Owner of " + row.name} {...saved} readOnly={!canEdit}
            validate={value => value.trim() ? undefined : "Enter an owner name."}
            onSave={(value, context) => saveOwner(row.id, value, context)}
            onCommit={snapshot => setSnapshots(current => ({ ...current, [row.id]: snapshot }))} />;
        } },
      ]} />
  </>;
}
function Details({ row, scope, load, collapse }: { row: Project; scope: string; load: ProjectDirectoryProps["loadDetails"]; collapse: () => void }) {
  const request = useCallback((context: { signal: AbortSignal }) => load(row.id, row.revision, context), [load, row.id, row.revision]);
  return <TableRowDetails contextKey={JSON.stringify([scope, row.id, row.revision])} load={request}>{description => <>
    <p>{description}</p><Button variant="outline" onClick={collapse}>Collapse details</Button>
  </>}</TableRowDetails>;
}

// Keep load/saveOwner/loadDetails stable and authorize workspace/user on the server.
// load returns an already processed page and exact total. Validate that response at your API boundary.
// saveOwner must compare context.revision on the server and return saved/error/conflict.
// Saves are per cell; cancelling cannot undo a server write. Refetch after ambiguous network outcomes.
// Saved views contain query settings only. Sensitive searches should use an application storage adapter.
`;

export const tableExpansionEntries: readonly CatalogEntry[] = [
  { id: "expanded-table-rows", name: "Expanded table rows", group: "Compositions", inventoryIds: ["I07"], description: "Open row details with cancellable loading, retry and focus recovery while keeping stable record identities.", tags: ["table", "details", "expand", "disclosure", "I07"] },
  { id: "saved-table-views", name: "Saved table views", group: "Compositions", inventoryIds: ["I09"], description: "Save, rename and restore complete table settings, with schema validation and workspace, user and permission boundaries.", tags: ["table", "views", "saved", "filters", "storage", "I09"] },
  { id: "virtualized-table", name: "Virtualized table", group: "Compositions", inventoryIds: ["I10"], description: "Render a window of a large page with measured row details, keyboard row navigation and a full-page reading option.", tags: ["table", "virtual", "performance", "keyboard", "I10"] },
  { id: "editable-table", name: "Editable table", group: "Compositions", inventoryIds: ["I11"], description: "Save individual cells with validation, draft retention, cancellation and explicit recovery from newer server versions.", tags: ["table", "edit", "save", "conflict", "I11"] },
].map(entry => ({ ...entry, group: "Compositions", source: "Original kit table extensions · native table semantics", sourceUrl: "https://www.w3.org/WAI/ARIA/apg/practices/grid-and-table-properties/", usage }));
