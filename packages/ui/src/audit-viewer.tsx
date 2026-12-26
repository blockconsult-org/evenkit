"use client";

import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { ActivityTimeline, type ActivityGroup } from "./activity-timeline.js";
import { classes } from "./classes.js";
import { ActionMessage, Badge, Spinner } from "./feedback.js";
import { SearchField } from "./form-controls.js";
import { IconButton } from "./icon-button.js";
import { ChevronDownIcon, DownloadIcon, FilterXIcon, RotateCcwIcon, XIcon } from "./icons.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection, useLocaleFormatters } from "./localization.js";
import { Pagination } from "./navigation.js";
import { useRemoteTable, type DataTableQuery, type RemoteTableResult } from "./remote-table.js";
import { SelectField } from "./select.js";
import type { TeamActionContext, TeamActionResult } from "./team-admin-types.js";
import { useTeamAction } from "./use-team-action.js";

export const defaultAuditViewerLabels = {
  label: "Audit activity", cancelled: "Export cancelled. A download or delivery that already started may still finish.", events: "Events",
  eventDetails: "Event details", eventDetailsFor: (action: string, actor: string) => `Event details: ${action} by ${actor}`, eventId: "Event ID", actorId: "Actor ID",
  administration: "Team administration", readOnly: "Read only", description: "Recorded activity, with the actor and outcome of each event.",
  export: "Export matching events", filters: "Filter audit activity", search: "Search audit activity", searchPlaceholder: "Search recorded activity…",
  actor: "Actor", allActors: "All actors", eventType: "Event type", allTypes: "All event types", outcome: "Outcome", allOutcomes: "All outcomes", clearFilters: "Clear audit filters",
  preparing: "Preparing export…", cancelExport: "Cancel export", exportReady: "Export ready", changed: "Activity or access changed", exportUnavailable: "Export unavailable", exportFailed: "Export failed",
  retryExport: "Retry export", refresh: "Refresh activity", readyMessage: "The requested export is ready.", unavailable: "Activity unavailable", refreshAccess: "Refresh access",
  timeline: "Audit events", noMatches: "No events match these filters. Clear the filters to see more activity.", empty: "No events have been recorded.",
  matchingCount: (count: number, formatted: ReactNode): ReactNode => <>{formatted} matching {count === 1 ? "event" : "events"}</>,
  timeZone: (zone: string) => `Times shown in ${zone}.`, pages: "Audit pages",
};
export type AuditViewerLabels = typeof defaultAuditViewerLabels;
declare module "./localization.js" { interface KitMessageCatalog { auditViewer: AuditViewerLabels } }

export interface AuditOption { id: string; label: string }
export interface AuditDetail { label: string; value: string }
export interface AuditRecord {
  id: string;
  actor: string;
  actorId: string;
  action: string;
  /** An ISO timestamp with an explicit offset or Z. */
  timestamp: string;
  kind: string;
  /** Recorded application outcome, never the state of a retryable UI action. */
  outcome: string;
  details?: readonly AuditDetail[];
}
export interface AuditCriteria {
  search: string;
  actorId: string | null;
  kind: string | null;
  outcome: string | null;
}
export interface AuditQuery extends AuditCriteria { pageIndex: number; pageSize: number }
export interface AuditViewerProps extends Omit<ComponentPropsWithoutRef<"section">, "children" | "onChange"> {
  /** Include team, principal and authorization revisions. Visibility is not authorization. */
  contextKey: string;
  query: AuditQuery;
  onQueryChange: (query: AuditQuery) => void;
  /** Memoize this callback; validate and authorize responses in the application. */
  load: (query: AuditQuery, context: TeamActionContext) => Promise<RemoteTableResult<AuditRecord>>;
  timeZone: string;
  locale?: string;
  actors?: readonly AuditOption[];
  kinds?: readonly AuditOption[];
  outcomes?: readonly AuditOption[];
  /** Hides records and prevents invoking the loader while this reason is present. */
  denied?: string;
  /** Export all matching events, independent of the current page. Delivery belongs to the host. */
  onExport?: (criteria: AuditCriteria, context: TeamActionContext) => Promise<TeamActionResult>;
  exportDisabledReason?: string;
  onRefreshContext?: () => void;
  label?: string;
  labels?: Partial<AuditViewerLabels>;
}

function filterOptions(options: readonly AuditOption[], selected: string | null, allLabel: string) {
  const available = selected !== null && !options.some(option => option.id === selected)
    ? [...options, { id: selected, label: selected }] : options;
  return [{ value: "all", label: allLabel }, ...available.map(option => ({ value: `value:${option.id}`, label: option.label }))];
}
function filterValue(value: string): string | null { return value === "all" ? null : value.slice("value:".length); }
function optionLabel(options: readonly AuditOption[], id: string) { return options.find(option => option.id === id)?.label ?? id; }

/** Controlled remote activity browsing. Storage, authorization and export delivery remain host-owned. */
export function AuditViewer({
  contextKey, query, onQueryChange, load, timeZone, locale: suppliedLocale, actors = [], kinds = [], outcomes = [],
  denied, onExport, exportDisabledReason, onRefreshContext, label, labels: overrides, className, dir, ...props
}: AuditViewerProps) {
  const labels = useComponentLabels("auditViewer", defaultAuditViewerLabels, overrides);
  const direction = useLocaleDirection();
  const localeConfig = useLocale();
  const locale = suppliedLocale ?? localeConfig.locale;
  const { formatNumber } = useLocaleFormatters();
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const exportButton = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const exportHasFocus = useRef(false);
  const setCancelButton = useCallback((node: HTMLButtonElement | null) => {
    if (!node) exportHasFocus.current = Boolean(cancelButton.current && cancelButton.current === cancelButton.current.ownerDocument.activeElement);
    cancelButton.current = node;
  }, []);
  const exportStarted = useRef(false);
  const focusedControl = useRef<HTMLElement | null>(null);
  const [notice, setNotice] = useState<{ key: string } | null>(null);
  const criteria = useMemo<AuditCriteria>(() => ({ search: query.search, actorId: query.actorId, kind: query.kind, outcome: query.outcome }), [query.search, query.actorId, query.kind, query.outcome]);
  const scopeKey = JSON.stringify([contextKey, criteria.search, criteria.actorId, criteria.kind, criteria.outcome, denied ?? null]);
  const exportKey = JSON.stringify([scopeKey, exportDisabledReason ?? null, Boolean(onExport)]);
  const action = useTeamAction(exportKey);
  const requestQuery: DataTableQuery = { pageIndex: query.pageIndex, pageSize: query.pageSize, search: query.search, sort: null };
  const loadPage = useCallback((page: DataTableQuery, request: { signal: AbortSignal }) => denied
    ? Promise.resolve({ data: [], total: 0 })
    : load({ ...criteria, pageIndex: page.pageIndex, pageSize: page.pageSize }, { signal: request.signal, contextKey }), [contextKey, criteria, denied, load]);
  const remote = useRemoteTable<AuditRecord>({ query: requestQuery, contextKey: scopeKey, load: loadPage });
  const cannotExport = Boolean(denied || exportDisabledReason || action.pending || action.result?.status === "stale" || action.result?.status === "denied");
  const lastPage = Math.max(0, Math.ceil(remote.total / query.pageSize) - 1);
  const pageResetPending = !denied && !remote.loading && !remote.error && query.pageIndex > lastPage;

  useLayoutEffect(() => {
    if (pageResetPending) onQueryChange({ ...query, pageIndex: lastPage });
  }, [pageResetPending, lastPage, query, onQueryChange]);

  useLayoutEffect(() => {
    if (action.pending && exportStarted.current) {
      exportStarted.current = false;
      cancelButton.current?.focus();
    } else if (!action.pending && exportHasFocus.current) {
      exportHasFocus.current = false;
      if (exportButton.current && !exportButton.current.disabled) exportButton.current.focus();
      else heading.current?.focus();
    }
  }, [action.pending, exportKey]);

  useLayoutEffect(() => {
    const previous = focusedControl.current;
    const active = document.activeElement;
    const lost = previous && (!previous.isConnected || previous.matches(":disabled"));
    if (lost && (active === document.body || active === previous)) {
      focusedControl.current = null;
      heading.current?.focus();
    }
  }, [scopeKey, query.pageIndex, query.pageSize, remote.loading, denied, cannotExport]);

  function changeQuery(next: AuditQuery) {
    action.reset();
    setNotice(null);
    onQueryChange(next);
  }
  function changeCriteria(patch: Partial<AuditCriteria>) { changeQuery({ ...query, ...patch, pageIndex: 0 }); }
  function resetFilters() {
    search.current?.focus();
    changeCriteria({ search: "", actorId: null, kind: null, outcome: null });
  }
  function refresh() {
    heading.current?.focus();
    action.reset();
    setNotice(null);
    remote.retry();
    onRefreshContext?.();
  }
  async function exportEvents() {
    if (!onExport || cannotExport) return;
    setNotice(null);
    exportStarted.current = true;
    const snapshot = { ...criteria };
    await action.run(request => onExport(snapshot, { signal: request.signal, contextKey }));
  }
  function cancelExport() {
    action.cancel();
    setNotice({ key: exportKey });
  }

  const groups: readonly ActivityGroup[] = denied || remote.loading || remote.error || pageResetPending ? [] : [{ id: "events", label: labels.events, events: remote.data.map(record => ({
    id: record.id, actor: record.actor, action: record.action, timestamp: record.timestamp,
    detail: <div className="pk-audit-event-detail">
      <div className="pk-audit-event-meta"><span>{optionLabel(kinds, record.kind)}</span><Badge size="sm" variant="outline">{optionLabel(outcomes, record.outcome)}</Badge></div>
      <details className="pk-audit-details">
        <summary aria-label={labels.eventDetailsFor(record.action, record.actor)}><span>{labels.eventDetails}</span><ChevronDownIcon size="sm" animation="static" /></summary>
        <dl><div><dt>{labels.eventId}</dt><dd className="pk-audit-identifier">{record.id}</dd></div><div><dt>{labels.actorId}</dt><dd className="pk-audit-identifier">{record.actorId}</dd></div>
          {record.details?.map((detail, index) => <div key={`${detail.label}-${index}`}><dt>{detail.label}</dt><dd>{detail.value}</dd></div>)}
        </dl>
      </details>
    </div>,
  })) }];
  const hasFilters = query.search !== "" || query.actorId !== null || query.kind !== null || query.outcome !== null;
  const stale = action.result?.status === "stale";
  const exportDenied = action.result?.status === "denied";
  return <LocaleDirectionProvider dir={dir}><section {...props} dir={dir ?? direction} ref={root} className={classes("pk-audit-viewer", className)} aria-labelledby={props["aria-label"] ? undefined : id}
    onFocusCapture={event => { if (event.target instanceof HTMLElement) focusedControl.current = event.target; props.onFocusCapture?.(event); }}
    onBlurCapture={event => {
      if (event.relatedTarget !== null) focusedControl.current = null;
      else {
        const previous = focusedControl.current;
        queueMicrotask(() => {
          if (focusedControl.current === previous && previous?.isConnected && previous.ownerDocument.activeElement !== previous) focusedControl.current = null;
        });
      }
      props.onBlurCapture?.(event);
    }}>
    <header className="pk-audit-header"><div className="pk-audit-heading"><div className="pk-audit-heading-meta"><span className="pk-audit-eyebrow">{labels.administration}</span><Badge size="sm" variant="outline">{labels.readOnly}</Badge></div><h2 ref={heading} tabIndex={-1} id={id}>{label ?? labels.label}</h2><p>{labels.description}</p></div>
      {onExport ? <IconButton ref={exportButton} label={labels.export} variant="outline" disabled={cannotExport} onClick={() => { void exportEvents(); }} aria-describedby={exportDisabledReason ? `${id}-export-reason` : undefined}><DownloadIcon size="sm" /></IconButton> : null}
    </header>
    {onExport && exportDisabledReason ? <p className="pk-audit-note" id={`${id}-export-reason`}>{exportDisabledReason}</p> : null}
    <div className="pk-audit-filter-panel" role="group" aria-label={labels.filters}>
      <div className="pk-audit-filters">
        <SearchField ref={search} fieldClassName="pk-audit-search" label={labels.search} placeholder={labels.searchPlaceholder} value={query.search} disabled={Boolean(denied)} onValueChange={value => changeCriteria({ search: value })} />
        <SelectField label={labels.actor} value={query.actorId === null ? "all" : `value:${query.actorId}`} options={filterOptions(actors, query.actorId, labels.allActors)} disabled={Boolean(denied)} onValueChange={value => changeCriteria({ actorId: filterValue(value) })} />
        <SelectField label={labels.eventType} value={query.kind === null ? "all" : `value:${query.kind}`} options={filterOptions(kinds, query.kind, labels.allTypes)} disabled={Boolean(denied)} onValueChange={value => changeCriteria({ kind: filterValue(value) })} />
        <SelectField label={labels.outcome} value={query.outcome === null ? "all" : `value:${query.outcome}`} options={filterOptions(outcomes, query.outcome, labels.allOutcomes)} disabled={Boolean(denied)} onValueChange={value => changeCriteria({ outcome: filterValue(value) })} />
      </div>
      {hasFilters && !denied ? <IconButton label={labels.clearFilters} className="pk-audit-reset" variant="ghost" size="sm" onClick={resetFilters}><FilterXIcon size="sm" /></IconButton> : null}
    </div>
    {action.pending ? <div className="pk-audit-export-pending"><p role="status"><Spinner size="sm" aria-hidden="true" />{labels.preparing}</p><IconButton ref={setCancelButton} label={labels.cancelExport} variant="outline" size="sm" onClick={cancelExport}><XIcon size="sm" /></IconButton></div> : null}
    {action.result ? <ActionMessage tone={action.result.status === "success" ? "success" : stale || exportDenied ? "warning" : "error"} heading={action.result.status === "success" ? labels.exportReady : stale ? labels.changed : exportDenied ? labels.exportUnavailable : labels.exportFailed}
      actions={action.result.status === "error" ? <IconButton label={labels.retryExport} variant="outline" size="sm" onClick={() => { void exportEvents(); }}><RotateCcwIcon size="sm" /></IconButton> : stale || exportDenied ? <IconButton label={labels.refresh} variant="outline" size="sm" onClick={refresh}><RotateCcwIcon size="sm" /></IconButton> : undefined}>
      {action.result.message ?? labels.readyMessage}
    </ActionMessage> : null}
    {notice?.key === exportKey ? <p className="pk-audit-note" role="status">{labels.cancelled}</p> : null}
    {denied ? <ActionMessage tone="warning" heading={labels.unavailable} {...(onRefreshContext ? { actions: <IconButton label={labels.refreshAccess} variant="outline" size="sm" onClick={refresh}><RotateCcwIcon size="sm" /></IconButton> } : {})}>{denied}</ActionMessage> : <>
      <ActivityTimeline key={JSON.stringify([scopeKey, query.pageIndex, query.pageSize])} label={labels.timeline} groups={groups} timeZone={timeZone} locale={locale} loading={remote.loading || pageResetPending} error={remote.error}
        onRetry={() => { heading.current?.focus(); remote.retry(); }} emptyMessage={hasFilters ? labels.noMatches : labels.empty} />
      <div className="pk-audit-pagination"><div className="pk-audit-pagination-info"><p className="pk-audit-note" role="status">{remote.loading ? "" : labels.matchingCount(remote.total, <strong>{formatNumber(remote.total, { locale })}</strong>)}</p><p className="pk-audit-timezone">{labels.timeZone(timeZone)}</p></div>
        <Pagination label={labels.pages} compact page={query.pageIndex + 1} pageCount={Math.max(1, Math.ceil(remote.total / query.pageSize))} busy={remote.loading || pageResetPending} disabled={Boolean(remote.error)} onPageChange={page => { heading.current?.focus(); changeQuery({ ...query, pageIndex: page - 1 }); }} />
      </div>
    </>}
  </section></LocaleDirectionProvider>;
}
