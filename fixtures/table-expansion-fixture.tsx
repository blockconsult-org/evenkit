"use client";

import { useState } from "react";
import { Button, DataTable, EditableTableCell, SavedTableViews, useSavedTableViews, useTableExpansion, type SavedTableViewState } from "@evenkit/ui";

const initial: SavedTableViewState = { search: "", sort: null, pageSize: 10, filters: {}, hiddenColumnIds: [], density: "default" };
const policy = { columnIds: ["name"], requiredColumnIds: ["name"], sortIds: ["name"], pageSizes: [10] };

export function PackedTableExpansionFixture() {
  const [rows, setRows] = useState([{ id: "one", name: "First record", revision: 1 }, { id: "two", name: "Second record", revision: 1 }]);
  const [view, setView] = useState(initial);
  const expansion = useTableExpansion("packed-table");
  const views = useSavedTableViews({ scope: { workspaceId: "packed-fixture", userId: "test", permissionKey: "editor", tableId: "table-extension-smoke", schemaKey: "1" }, policy });
  return <section aria-label="Packed table extensions">
    <SavedTableViews controller={views} value={view} onApply={setView} />
    <DataTable data={rows} getRowId={row => row.id} caption="Packed records" contextKey="packed-table" searchable={false} pageSizeOptions={[10]}
      hiddenColumnIds={view.hiddenColumnIds} density={view.density} virtualization={{ height: 320 }}
      expansion={{ ...expansion, getRowLabel: row => row.name, renderDetails: (row, { collapse }) => <><p>Details for {row.name}.</p><Button onClick={collapse}>Collapse packed details</Button></> }}
      columns={[{ id: "name", header: "Record", accessor: row => row.name, hideable: false, cell: row => <EditableTableCell columnId="name" label={`Name of ${row.id}`}
        value={row.name} revision={row.revision} onSave={(value, context) => ({ status: "saved", value, revision: Number(context.revision) + 1 })}
        onCommit={snapshot => setRows(current => current.map(item => item.id === row.id ? { ...item, name: snapshot.value, revision: Number(snapshot.revision) } : item))} /> }]} />
  </section>;
}
