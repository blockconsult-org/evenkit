"use client";

import { createContext, useContext, useId, type ReactNode } from "react";
import { InlineEdit, type InlineEditProps } from "./inline-edit.js";

interface TableCellContextValue {
  rowId: string;
  scope: string;
  retain: (cellId: string, editing: boolean) => void;
}
const TableCellContext = createContext<TableCellContextValue | null>(null);

/** Internal row boundary shared by the table renderer and its editing cells. */
export function TableCellProvider({ value, children }: { value: TableCellContextValue; children: ReactNode }) {
  return <TableCellContext.Provider value={value}>{children}</TableCellContext.Provider>;
}
export interface EditableTableCellProps extends Omit<InlineEditProps, "contextKey"> {
  /** Stable column identity. The table supplies record and workspace identities. */
  columnId: string;
  /** Required only outside DataTable; otherwise derived from the table scope, row and column. */
  contextKey?: string;
}
export function EditableTableCell({ columnId, contextKey, onEditingChange, ...props }: EditableTableCellProps) {
  const context = useContext(TableCellContext);
  const cellId = useId();
  if (!context && contextKey === undefined) throw new Error("EditableTableCell needs a DataTable row or an explicit contextKey.");
  return <InlineEdit {...props} className={["pk-editable-table-cell", props.className].filter(Boolean).join(" ")}
    contextKey={contextKey ?? JSON.stringify([context!.scope, context!.rowId, columnId])}
    onEditingChange={editing => { context?.retain(cellId, editing); onEditingChange?.(editing); }} />;
}
