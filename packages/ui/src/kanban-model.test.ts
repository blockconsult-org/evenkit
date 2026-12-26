import { describe, expect, it } from "vitest";
import { applyKanbanMove, validateKanbanColumns, type KanbanColumn } from "./kanban-model.js";

const columns: readonly KanbanColumn[] = [
  { id: "todo", title: "Planned", items: [{ id: "a", title: "A" }, { id: "b", title: "B" }, { id: "c", title: "C" }] },
  { id: "done", title: "Done", items: [{ id: "d", title: "D" }] },
];

describe("board ordering integrity", () => {
  it("moves within and across columns without mutating source or dropping items", () => {
    const reordered = applyKanbanMove(columns, { kind: "item", itemId: "a", columnId: "todo", index: 2 });
    expect(reordered[0]?.items.map(item => item.id)).toEqual(["b", "c", "a"]);
    const moved = applyKanbanMove(reordered, { kind: "item", itemId: "c", columnId: "done", index: 0 });
    expect(moved.map(column => column.items.map(item => item.id))).toEqual([["b", "a"], ["c", "d"]]);
    expect(columns.map(column => column.items.map(item => item.id))).toEqual([["a", "b", "c"], ["d"]]);
    expect(applyKanbanMove(moved, { kind: "column", columnId: "done", index: 0 }).map(column => column.id)).toEqual(["done", "todo"]);
  });
  it("rejects stale targets, duplicate identities and invalid indexes before editing", () => {
    expect(() => applyKanbanMove(columns, { kind: "item", itemId: "gone", columnId: "done", index: 0 })).toThrow("no longer available");
    expect(() => applyKanbanMove(columns, { kind: "item", itemId: "a", columnId: "done", index: 3 })).toThrow("out of range");
    expect(() => applyKanbanMove(columns, { kind: "column", columnId: "done", index: -1 })).toThrow("nonnegative");
    expect(() => validateKanbanColumns([...columns, { id: "other", title: "Other", items: [{ id: "a", title: "Duplicate" }] }])).toThrow("unique");
  });
});
