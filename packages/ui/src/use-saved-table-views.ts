"use client";

import { useEffect, useMemo, useState } from "react";
import { mutateTableViews, parseTableViews, serializeTableViews, tableViewStorageKey, type SavedTableView, type SavedTableViewState, type TableViewError, type TableViewMutation, type TableViewPolicy, type TableViewResult, type TableViewScope } from "./saved-table-views-model.js";

export interface TableViewStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  subscribe?: (key: string, changed: () => void) => () => void;
}
export const localTableViewStorage: TableViewStorage = {
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: key => window.localStorage.removeItem(key),
  subscribe: (key, changed) => {
    const listener = (event: StorageEvent) => { if ((event.key === key || event.key === null) && event.storageArea === window.localStorage) changed(); };
    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  },
};
export interface UseSavedTableViewsOptions {
  scope: TableViewScope;
  policy: TableViewPolicy;
  /** Keep custom adapters stable. The default reads browser storage after mount, never during SSR. */
  storage?: TableViewStorage;
}
interface LoadedViews { key: string; views: SavedTableView[]; error: TableViewError | null }

export function useSavedTableViews({ scope, policy, storage = localTableViewStorage }: UseSavedTableViewsOptions) {
  const storageKey = tableViewStorageKey(scope);
  const scopeKey = JSON.stringify([storageKey, policy]);
  const [state, setState] = useState<LoadedViews | null>(null);
  const [attempt, setAttempt] = useState(0);
  const identity = useMemo(() => ({ scope: { ...scope }, policy }), [scopeKey]);
  const current = state?.key === scopeKey ? state : null;
  function read(): TableViewResult<SavedTableView[]> {
    try { return parseTableViews(storage.getItem(storageKey), identity.scope, identity.policy); }
    catch { return { ok: false, error: "storage-unavailable" }; }
  }
  useEffect(() => {
    const reload = () => {
      let result: TableViewResult<SavedTableView[]>;
      try { result = parseTableViews(storage.getItem(storageKey), identity.scope, identity.policy); }
      catch { result = { ok: false, error: "storage-unavailable" }; }
      setState({ key: scopeKey, views: result.ok ? result.value : [], error: result.ok ? null : result.error });
    };
    reload();
    try { return storage.subscribe?.(storageKey, reload); }
    catch { setState({ key: scopeKey, views: [], error: "storage-unavailable" }); }
  }, [scopeKey, storageKey, identity, storage, attempt]);

  function mutate(mutation: TableViewMutation): TableViewResult<SavedTableView[]> {
    // Re-read before writing so a view created in another tab is not discarded by an old snapshot.
    const loaded = read();
    if (!loaded.ok) { setState({ key: scopeKey, views: [], error: loaded.error }); return loaded; }
    const next = mutateTableViews(loaded.value, mutation, identity.policy);
    if (!next.ok) return next;
    const serialized = serializeTableViews(next.value, identity.scope, identity.policy);
    if (!serialized.ok) return serialized;
    try { storage.setItem(storageKey, serialized.value); }
    catch { return { ok: false, error: "storage-unavailable" }; }
    setState({ key: scopeKey, views: next.value, error: null });
    return next;
  }
  function create(name: string, value: SavedTableViewState): TableViewResult<SavedTableView> {
    const id = crypto.randomUUID();
    const result = mutate({ type: "create", id, name, state: value });
    return result.ok ? { ok: true, value: result.value.find(view => view.id === id)! } : result;
  }
  function discard(): TableViewResult<null> {
    try { storage.removeItem(storageKey); }
    catch { return { ok: false, error: "storage-unavailable" }; }
    setState({ key: scopeKey, views: [], error: null });
    return { ok: true, value: null };
  }
  return {
    scopeKey, storageKey, policy: identity.policy, views: current?.views ?? [], loading: current === null, error: current?.error ?? null,
    create, update: (id: string, value: SavedTableViewState) => mutate({ type: "update", id, state: value }),
    rename: (id: string, name: string) => mutate({ type: "rename", id, name }), remove: (id: string) => mutate({ type: "delete", id }),
    discard, retry: () => setAttempt(value => value + 1),
  };
}
export type SavedTableViewsController = ReturnType<typeof useSavedTableViews>;
