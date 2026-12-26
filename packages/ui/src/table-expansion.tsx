"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "./button.js";
import { Spinner } from "./feedback.js";
import { LocaleDirectionProvider, useComponentLabels, useLocaleDirection } from "./localization.js";

export interface TableExpansionLabels { column: string; toggle: (label: string, expanded: boolean) => string; details: (label: string) => string }
export interface TableRowDetailsLabels { region: string; loading: string; failed: string; retry: string }
export interface TableWindowLabels { goTo: string; jump: string; showAll: string; showWindow: string; help: string }
declare module "./localization.js" { interface KitMessageCatalog { tableExpansion: TableExpansionLabels; tableRowDetails: TableRowDetailsLabels; tableWindow: TableWindowLabels } }
export const defaultTableExpansionLabels: TableExpansionLabels = { column: "Row details", toggle: (label, expanded) => `${expanded ? "Hide" : "Show"} details for ${label}`, details: label => `Details for ${label}` };
const defaultDetailLabels: TableRowDetailsLabels = { region: "Row details", loading: "Loading details…", failed: "Details could not be loaded.", retry: "Retry details" };

export interface DataTableExpansion<T extends object> {
  expandedIds: readonly string[];
  onExpandedChange: (ids: readonly string[]) => void;
  renderDetails: (row: T, actions: { collapse: () => void }) => ReactNode;
  canExpand?: (row: T) => boolean;
  getRowLabel?: (row: T) => string;
  columnLabel?: string;
  toggleLabel?: (label: string, expanded: boolean) => string;
  detailsLabel?: (label: string) => string;
}
export interface DataTableVirtualization {
  /** Maximum viewport height in CSS pixels. Omit to use ten default token-height rows. */
  height?: number;
  estimatedRowHeight?: number;
  overscan?: number;
  labels?: Partial<TableWindowLabels>;
}

/** Like selection, expansion belongs to a scope, not to reused row IDs alone. */
export function useTableExpansion(scopeKey: string) {
  const [state, setState] = useState<{ scopeKey: string; ids: readonly string[] }>({ scopeKey, ids: [] });
  if (state.scopeKey !== scopeKey) setState({ scopeKey, ids: [] });
  const onExpandedChange = useCallback((ids: readonly string[]) => setState({ scopeKey, ids: [...new Set(ids)] }), [scopeKey]);
  return { expandedIds: state.scopeKey === scopeKey ? state.ids : [], onExpandedChange };
}

export interface TableRowDetailsProps<T> {
  /** Include row identity, revision, workspace and permission scope. */
  contextKey: string;
  load: (context: { signal: AbortSignal }) => Promise<T>;
  children: (data: T) => ReactNode;
  labels?: Partial<TableRowDetailsLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

/** A detail region owns a cancellable request only while the expanded row is mounted. */
export function TableRowDetails<T>({ contextKey, load, children, labels: overrides, dir: suppliedDir }: TableRowDetailsProps<T>) {
  const labels = useComponentLabels("tableRowDetails", defaultDetailLabels, overrides);
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const root = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<({ key: string; attempt: number; load: TableRowDetailsProps<T>["load"] } & ({ status: "loaded"; data: T } | { status: "error" })) | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    Promise.resolve().then(() => load({ signal: controller.signal })).then(data => {
      if (active && !controller.signal.aborted) setState({ key: contextKey, attempt, load, status: "loaded", data });
    }).catch(() => {
      if (active && !controller.signal.aborted) setState({ key: contextKey, attempt, load, status: "error" });
    });
    return () => { active = false; controller.abort(); };
  }, [contextKey, attempt, load]);
  const current = state?.key === contextKey && state.attempt === attempt && state.load === load ? state : null;
  return <LocaleDirectionProvider dir={dir}><div ref={root} dir={dir} className="pk-table-row-details" role="group" aria-label={labels.region} tabIndex={-1}>
    {!current ? <p className="pk-table-detail-status" role="status"><Spinner size="sm" aria-hidden="true" />{labels.loading}</p>
      : current.status === "error" ? <div className="pk-table-detail-error"><p role="alert">{labels.failed}</p><Button variant="outline" size="sm" onClick={event => {
        if (event.currentTarget.ownerDocument.activeElement === event.currentTarget) root.current?.focus();
        setAttempt(value => value + 1);
      }}>{labels.retry}</Button></div> : children(current.data)}
  </div></LocaleDirectionProvider>;
}
