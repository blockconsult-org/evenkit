import type { ReactNode } from "react";

export interface KanbanItem {
  id: string;
  title: string;
  description?: string;
  tags?: readonly string[];
  content?: ReactNode;
}
export interface KanbanColumn {
  id: string;
  title: string;
  items: readonly KanbanItem[];
}
export type KanbanMove =
  | { kind: "item"; itemId: string; columnId: string; /** Index after removing the item from its source. */ index: number }
  | { kind: "column"; columnId: string; index: number };

export type KanbanIssueCode = "columnIds" | "itemIds" | "index" | "missingColumn" | "columnIndex" | "missingItem" | "itemIndex";
const issueMessages: Record<KanbanIssueCode, string> = {
  columnIds: "Board columns need unique, nonempty IDs.", itemIds: "Board cards need unique, nonempty IDs.",
  index: "The destination index must be a nonnegative integer.", missingColumn: "The destination column is no longer available.",
  columnIndex: "The destination column index is out of range.", missingItem: "The card is no longer available.",
  itemIndex: "The destination card index is out of range.",
};
export function kanbanIssueMessage(code: KanbanIssueCode): string { return issueMessages[code]; }
export class KanbanIssueError extends Error {
  readonly code: KanbanIssueCode;
  constructor(code: KanbanIssueCode) { super(kanbanIssueMessage(code)); this.name = "KanbanIssueError"; this.code = code; }
}

export function validateKanbanColumns(columns: readonly KanbanColumn[]): void {
  const columnIds = new Set<string>();
  const itemIds = new Set<string>();
  for (const column of columns) {
    if (!column.id || columnIds.has(column.id)) throw new KanbanIssueError("columnIds");
    columnIds.add(column.id);
    for (const item of column.items) {
      if (!item.id || itemIds.has(item.id)) throw new KanbanIssueError("itemIds");
      itemIds.add(item.id);
    }
  }
}

/** Immutable ordering operation. Invalid destinations fail without dropping a card. */
export function applyKanbanMove(columns: readonly KanbanColumn[], move: KanbanMove): readonly KanbanColumn[] {
  validateKanbanColumns(columns);
  if (!Number.isInteger(move.index) || move.index < 0) throw new KanbanIssueError("index");
  const destination = columns.find(column => column.id === move.columnId);
  if (!destination) throw new KanbanIssueError("missingColumn");
  if (move.kind === "column") {
    if (move.index >= columns.length) throw new KanbanIssueError("columnIndex");
    const next = columns.filter(column => column.id !== move.columnId);
    next.splice(move.index, 0, destination);
    return next;
  }
  const item = columns.flatMap(column => column.items).find(item => item.id === move.itemId);
  if (!item) throw new KanbanIssueError("missingItem");
  const remaining = destination.items.filter(item => item.id !== move.itemId);
  if (move.index > remaining.length) throw new KanbanIssueError("itemIndex");
  remaining.splice(move.index, 0, item);
  return columns.map(column => column.id === destination.id ? { ...column, items: remaining } : {
    ...column, items: column.items.filter(item => item.id !== move.itemId),
  });
}
