import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DataTable, type DataTableProps } from "./data-table.js";
import { BulkActionBar, ColumnSettings, SortControl } from "./table-controls.js";
import { LocaleProvider, type LocaleMessages } from "./localization.js";

interface Row { id: string; amount: number }
const props: DataTableProps<Row> = { data: [{ id: "row", amount: 1234.5 }], columns: [{ id: "amount", header: "Host amount", accessor: row => row.amount }], getRowId: row => row.id, caption: "Host table",
  remote: { query: { pageIndex: 0, pageSize: 10, search: "", sort: null }, total: 1234, onQueryChange: () => {} },
  selection: { selectedIds: ["row"], onSelectionChange: () => {}, getRowLabel: row => row.id },
};
const messages: LocaleMessages = {
  dataTable: { search: "Datensätze suchen", selectRow: label => `${label} auswählen`, sortColumn: label => `Nach ${label} sortieren`, rowsPerPage: "Zeilen pro Seite" },
  tableExpansion: { column: "Zeilendetails", toggle: label => `Details zu ${label}` },
  tableWindow: { goTo: "Zeile aufrufen", jump: "Aufrufen" },
  sortControl: { label: "Sortierung", field: () => "Sortierfeld", ascending: "Aufsteigend" },
  bulkActionBar: { clear: "Auswahl löschen" },
  columnSettings: { label: "Darstellung" },
};
describe("localized table contracts", () => {
  it("formats counts/cells and translates native and enhanced row controls", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages }, createElement(DataTable<Row>, { ...props,
      contextKey: "scope", virtualization: {}, expansion: { expandedIds: [], onExpandedChange: () => {}, getRowLabel: row => row.id, renderDetails: () => "Details" },
    })));
    for (const text of ["1.234,5", "1.234 records", "Datensätze suchen", "Zeilen pro Seite", "Zeilendetails", "Zeile aufrufen", "Host table"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="row auswählen"');
    expect(html).toContain('aria-label="Nach Host amount sortieren"');
    expect(html).toContain('aria-label="Details zu row"');
    expect(html).toMatch(/dir="rtl" class="pk-data-table"/);
  });
  it("preserves instance messages and direction, and leaves unconfigured DOM direction inherited", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { messages, dir: "rtl" }, createElement(Fragment, null,
      createElement(DataTable<Row>, { ...props, dir: "ltr", searchLabel: "Local search", labels: { rowsPerPage: "Local rows" } }),
      createElement(SortControl, { fields: [{ id: "name", label: "Host name" }], value: { id: "name", direction: "asc" }, onValueChange: () => {} }),
      createElement(BulkActionBar, { count: 1234, scopeLabel: "Host scope", onClear: () => {}, labels: { clear: "Local clear" } }),
      createElement(ColumnSettings, { columns: [{ id: "name", label: "Host name" }], hiddenIds: [], onHiddenIdsChange: () => {}, density: "default", onDensityChange: () => {} }),
    )));
    for (const text of ["Local search", "Local rows", "Sortierung", "Sortierfeld", "Local clear", "Darstellung", "Host scope"]) expect(html).toContain(text);
    expect(html).toMatch(/dir="ltr" class="pk-data-table"/);
    const native = renderToStaticMarkup(createElement("div", { dir: "rtl" }, createElement(DataTable<Row>, props)));
    expect(native).toContain('<div class="pk-data-table"');
  });
});
