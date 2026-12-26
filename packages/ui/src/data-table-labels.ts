import { formatNumber } from "./formatting-utils.js";

export interface DataTableLabels {
  search: string; searchPlaceholder: string; clearSearch: string;
  emptyTitle: string; emptyDescription: string; noMatches: string; noMatchesDescription: string;
  loading: string; unavailable: string; updating: string; failedTitle: string; retry: string;
  selectedRecords: string; bulkActions: string; clearSelection: string; selectPage: string;
  selectRow: (label: string) => string; sortColumn: (label: string) => string; region: (caption: string) => string;
  selectedCount: (count: number, locale: string) => string;
  range: (start: number, end: number, total: number, locale: string) => string;
  selectionStatus: (range: string, selection: string) => string;
  rowsPerPage: string; pageUnavailable: string; updatingPage: string;
  page: (current: number, count: number, locale: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { dataTable: DataTableLabels } }
export const defaultDataTableLabels: DataTableLabels = {
  search: "Search records", searchPlaceholder: "Search…", clearSearch: "Clear search",
  emptyTitle: "No records yet", emptyDescription: "Add a record to get started.", noMatches: "No matching records", noMatchesDescription: "Try a different search or clear the current search.",
  loading: "Loading records…", unavailable: "Records unavailable", updating: "Updating records…", failedTitle: "Records could not be loaded", retry: "Try again",
  selectedRecords: "Selected records", bulkActions: "Bulk actions", clearSelection: "Clear selection", selectPage: "Select all rows on this page",
  selectRow: label => `Select ${label}`, sortColumn: label => `Sort by ${label}`, region: caption => `${caption} table`,
  selectedCount: (count, locale) => `${formatNumber(count, { locale })} selected`,
  range: (start, end, total, locale) => total === 0 ? `${formatNumber(0, { locale })} records` : `${formatNumber(start, { locale })}–${formatNumber(end, { locale })} of ${formatNumber(total, { locale })} ${total === 1 ? "record" : "records"}`,
  selectionStatus: (range, selection) => `${range} · ${selection}`,
  rowsPerPage: "Rows per page", pageUnavailable: "Page unavailable", updatingPage: "Updating page",
  page: (current, count, locale) => `Page ${formatNumber(current, { locale })} of ${formatNumber(count, { locale })}`,
};
