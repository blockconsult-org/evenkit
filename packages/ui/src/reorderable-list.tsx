"use client";

import { useComponentLabels } from "./localization.js";
import type { ReactNode } from "react";
import { KanbanBoard, type KanbanItem, type KanbanSaveContext, type KanbanLabels } from "./kanban.js";

export interface ReorderableListProps {
  title: string;
  defaultItems: readonly KanbanItem[];
  onSave: (items: readonly KanbanItem[], context: KanbanSaveContext) => Promise<void>;
  renderItem?: (item: KanbanItem) => ReactNode;
  className?: string;
  locale?: string;
  dir?: "ltr" | "rtl";
  labels?: Partial<KanbanLabels>;
  columnLabel?: string;
}
export interface ReorderableListLabels { column: string }
declare module "./localization.js" { interface KitMessageCatalog { reorderableList: ReorderableListLabels } }

/** Shares board ordering, rollback, touch handles and keyboard move controls. */
export function ReorderableList({ title, defaultItems, onSave, renderItem, className, columnLabel, ...props }: ReorderableListProps) {
  const labels = useComponentLabels("reorderableList", { column: "Items" });
  return <KanbanBoard {...props} title={title} labels={{ ...props.labels, listColumn: columnLabel ?? props.labels?.listColumn ?? labels.column }} defaultColumns={[{ id: "items", title: columnLabel ?? labels.column, items: defaultItems }]} onSave={(columns, context) => onSave(columns[0]?.items ?? [], context)} layout="list" reorderColumns={false} filterable={false} {...(renderItem ? { renderItem } : {})} {...(className ? { className } : {})} />;
}
