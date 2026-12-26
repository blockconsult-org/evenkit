import { z } from "zod";

const identifier = z.string().min(1).max(200);
const scopeSchema = z.strictObject({ workspaceId: identifier, userId: identifier, permissionKey: identifier, tableId: identifier, schemaKey: identifier });
const stateSchema = z.strictObject({
  search: z.string().max(2000),
  sort: z.strictObject({ id: identifier, direction: z.enum(["asc", "desc"]) }).nullable(),
  hiddenColumnIds: z.array(identifier).max(200),
  density: z.enum(["default", "compact"]),
  pageSize: z.number().int().positive().max(10000),
  filters: z.record(identifier, z.array(z.string().max(500)).max(100)),
});
const viewSchema = z.strictObject({ id: identifier, name: z.string().trim().min(1).max(80), updatedAt: z.number().int().nonnegative(), state: stateSchema });
const envelopeSchema = z.strictObject({ version: z.literal(1), scope: scopeSchema, views: z.array(viewSchema).max(50) });

export type TableViewScope = z.infer<typeof scopeSchema>;
export type SavedTableViewState = z.infer<typeof stateSchema>;
export type SavedTableView = z.infer<typeof viewSchema>;
export interface TableViewPolicy {
  columnIds: readonly string[];
  requiredColumnIds?: readonly string[];
  sortIds: readonly string[];
  filters?: readonly { id: string; values?: readonly string[] }[];
  pageSizes: readonly number[];
}
export type TableViewError = "invalid-storage" | "storage-unavailable" | "invalid-state" | "invalid-name" | "duplicate-name" | "missing-view" | "view-limit";
export type TableViewResult<T> = { ok: true; value: T } | { ok: false; error: TableViewError };

/** Version and every authorization boundary are part of the key, and checked inside the payload too. */
export function tableViewStorageKey(scope: TableViewScope): string {
  const parsed = scopeSchema.parse(scope);
  return `evenkit.table-views:${JSON.stringify([1, parsed.workspaceId, parsed.userId, parsed.permissionKey, parsed.tableId, parsed.schemaKey])}`;
}
export function validateTableViewState(value: unknown, policy: TableViewPolicy): TableViewResult<SavedTableViewState> {
  const parsed = stateSchema.safeParse(value);
  if (!parsed.success) return { ok: false, error: "invalid-state" };
  const state = parsed.data;
  const hidden = new Set(state.hiddenColumnIds);
  const filters = new Map(policy.filters?.map(filter => [filter.id, filter]));
  if (policy.columnIds.length === 0 || hidden.size !== state.hiddenColumnIds.length ||
    state.hiddenColumnIds.some(id => !policy.columnIds.includes(id) || policy.requiredColumnIds?.includes(id)) ||
    !policy.columnIds.some(id => !hidden.has(id)) || !policy.pageSizes.includes(state.pageSize) ||
    (state.sort !== null && !policy.sortIds.includes(state.sort.id)) ||
    Object.entries(state.filters).some(([id, values]) => !filters.has(id) || new Set(values).size !== values.length || values.some(value => filters.get(id)?.values && !filters.get(id)?.values?.includes(value)))) {
    return { ok: false, error: "invalid-state" };
  }
  return { ok: true, value: state };
}

/** Reject the complete payload on schema drift instead of partially restoring an unintended query. */
export function parseTableViews(raw: string | null, scope: TableViewScope, policy: TableViewPolicy): TableViewResult<SavedTableView[]> {
  if (raw === null) return { ok: true, value: [] };
  if (raw.length > 1_000_000) return { ok: false, error: "invalid-storage" };
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return { ok: false, error: "invalid-storage" }; }
  const result = envelopeSchema.safeParse(value);
  if (!result.success || tableViewStorageKey(result.data.scope) !== tableViewStorageKey(scope)) return { ok: false, error: "invalid-storage" };
  const views = result.data.views;
  if (new Set(views.map(view => view.id)).size !== views.length || new Set(views.map(view => view.name.toLowerCase())).size !== views.length ||
    views.some(view => !validateTableViewState(view.state, policy).ok)) return { ok: false, error: "invalid-storage" };
  return { ok: true, value: views };
}

export function serializeTableViews(views: readonly SavedTableView[], scope: TableViewScope, policy: TableViewPolicy): TableViewResult<string> {
  const raw = JSON.stringify({ version: 1, scope, views });
  const result = parseTableViews(raw, scope, policy);
  return result.ok ? { ok: true, value: raw } : result;
}

export type TableViewMutation =
  | { type: "create"; id: string; name: string; state: SavedTableViewState }
  | { type: "update"; id: string; state: SavedTableViewState }
  | { type: "rename"; id: string; name: string }
  | { type: "delete"; id: string };

export function mutateTableViews(views: readonly SavedTableView[], mutation: TableViewMutation, policy: TableViewPolicy, now = Date.now()): TableViewResult<SavedTableView[]> {
  const existing = views.find(view => view.id === mutation.id);
  if (mutation.type !== "create" && !existing) return { ok: false, error: "missing-view" };
  if (mutation.type === "create" && (views.length >= 50 || existing)) return { ok: false, error: "view-limit" };
  if (mutation.type === "delete") return { ok: true, value: views.filter(view => view.id !== mutation.id) };
  const name = "name" in mutation ? mutation.name.trim() : existing!.name;
  if (name.length === 0 || name.length > 80) return { ok: false, error: "invalid-name" };
  if (views.some(view => view.id !== mutation.id && view.name.toLowerCase() === name.toLowerCase())) return { ok: false, error: "duplicate-name" };
  const state = validateTableViewState("state" in mutation ? mutation.state : existing!.state, policy);
  if (!state.ok) return state;
  const next = { id: mutation.id, name, updatedAt: now, state: state.value };
  return { ok: true, value: mutation.type === "create" ? [...views, next] : views.map(view => view.id === mutation.id ? next : view) };
}
