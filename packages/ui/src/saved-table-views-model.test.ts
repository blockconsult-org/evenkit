import { describe, expect, it } from "vitest";
import { mutateTableViews, parseTableViews, serializeTableViews, tableViewStorageKey, validateTableViewState, type SavedTableView, type SavedTableViewState, type TableViewScope } from "./saved-table-views-model.js";

const scope: TableViewScope = { workspaceId: "studio", userId: "one", permissionKey: "editor", tableId: "projects", schemaKey: "1" };
const policy = { columnIds: ["name", "owner", "phase"], requiredColumnIds: ["name"], sortIds: ["name", "owner"], filters: [{ id: "phase", values: ["Active", "Paused"] }], pageSizes: [25, 200] };
const state: SavedTableViewState = { pageSize: 25, search: "term", sort: { id: "owner", direction: "asc" }, density: "compact", hiddenColumnIds: ["phase"], filters: { phase: ["Active"] } };
const views: SavedTableView[] = [{ id: "first", name: "Active projects", updatedAt: 10, state }];
const payload = (value: unknown = views) => JSON.stringify({ version: 1, scope, views: value });

describe("saved table view boundaries", () => {
  it("round trips a complete query without pagination and isolates every scope boundary", () => {
    const encoded = serializeTableViews(views, scope, policy);
    expect(encoded).toEqual({ ok: true, value: payload() });
    expect(parseTableViews(payload(), scope, policy)).toEqual({ ok: true, value: views });
    for (const field of Object.keys(scope) as (keyof TableViewScope)[]) {
      const other = { ...scope, [field]: "other" };
      expect(tableViewStorageKey(other)).not.toBe(tableViewStorageKey(scope));
      expect(parseTableViews(payload(), other, policy)).toEqual({ ok: false, error: "invalid-storage" });
    }
    expect(parseTableViews(null, scope, policy)).toEqual({ ok: true, value: [] });
  });
  it("rejects malformed, future-version, stale, duplicate and oversized storage without partial recovery", () => {
    for (const raw of ["{", "[]", JSON.stringify({ version: 2, scope, views }), payload([...views, ...views]), payload([{ ...views[0], state: { ...state, pageIndex: 3 } }]), payload([{ ...views[0], state: { ...state, sort: { id: "removed", direction: "asc" } } }]), " ".repeat(1_000_001)]) {
      expect(parseTableViews(raw, scope, policy)).toEqual({ ok: false, error: "invalid-storage" });
    }
    expect(parseTableViews(payload([...views, { ...views[0], id: "second", name: "ACTIVE PROJECTS" }]), scope, policy).ok).toBe(false);
    expect(parseTableViews(payload(), scope, { ...policy, columnIds: ["name", "owner"] }).ok).toBe(false);
  });
  it("validates hidden required/final columns, sort IDs, filters and approved page sizes", () => {
    const invalid = [
      { hiddenColumnIds: ["name"] }, { hiddenColumnIds: ["phase", "phase"] }, { hiddenColumnIds: ["gone"] }, { pageSize: 30 },
      { filters: { secret: ["Active"] } }, { filters: { phase: ["Unknown"] } }, { filters: { phase: ["Active", "Active"] } },
      { sort: { id: "phase", direction: "asc" } },
    ];
    for (const patch of invalid) expect(validateTableViewState({ ...state, ...patch }, policy).ok).toBe(false);
    expect(validateTableViewState({ ...state, hiddenColumnIds: ["name", "owner", "phase"] }, { ...policy, requiredColumnIds: [] }).ok).toBe(false);
    const validated = validateTableViewState(state, policy);
    if (!validated.ok) throw new Error("Expected valid state");
    validated.value.filters.phase?.push("Paused");
    expect(state.filters.phase).toEqual(["Active"]);
  });
  it("creates, updates, renames and deletes immutably and rejects stale targets", () => {
    const created = mutateTableViews(views, { type: "create", id: "new", name: "  Overview  ", state }, policy, 20);
    if (!created.ok) throw new Error("Expected create");
    expect(created.value[1]?.name).toBe("Overview");
    const updated = mutateTableViews(created.value, { type: "update", id: "new", state: { ...state, search: "changed" } }, policy, 30);
    if (!updated.ok) throw new Error("Expected update");
    expect(updated.value[1]?.updatedAt).toBe(30);
    const renamed = mutateTableViews(updated.value, { type: "rename", id: "new", name: "Latest" }, policy);
    if (!renamed.ok) throw new Error("Expected rename");
    expect(mutateTableViews(renamed.value, { type: "delete", id: "new" }, policy)).toEqual({ ok: true, value: views });
    expect(mutateTableViews(views, { type: "rename", id: "gone", name: "Latest" }, policy)).toEqual({ ok: false, error: "missing-view" });
    expect(mutateTableViews(views, { type: "create", id: "new", name: "active projects", state }, policy)).toEqual({ ok: false, error: "duplicate-name" });
    expect(mutateTableViews(views, { type: "rename", id: "first", name: " " }, policy)).toEqual({ ok: false, error: "invalid-name" });
    expect(views[0]?.state.search).toBe("term");
  });
});
