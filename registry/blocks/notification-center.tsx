"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { ActionMessage, Button, CheckIcon, Checkbox, EmptyState, IconButton, InboxIcon, LocaleDirectionProvider, MailIcon, NotificationList, Pagination, Spinner, UnreadIndicator, useComponentLabels, useLocaleDirection, useLocaleFormatters, type NotificationGroup, type NotificationOperation, type NotificationPage, type NotificationRequestContext } from "@evenkit/ui";

export interface NotificationCenterLabels {
  title: string; unread: string; markPageRead: string; pageActions: string; selectPage: string; markSelectedRead: string; markSelectedUnread: string;
  loadingFailed: string; retryLoading: string; emptyTitle: string; emptyDescription: string; pageFailed: string; actionFailed: string; retryRequest: string; pages: string;
  updating: string; loading: string; contextChanged: string; actionCompleted: string; invalidPage: string; requestFailed: string;
  unreadSummary: (count: number, formatted: string) => string;
  pageSummary: (count: number, formatted: string, page: string, pageCount: string | undefined) => string;
  selectionSummary: (count: string) => string; pageLoaded: (page: string) => string;
  readCompleted: (count: number, formatted: string, read: boolean) => string;
}
declare module "@evenkit/ui" { interface KitMessageCatalog { notificationCenter: NotificationCenterLabels } }
const defaultLabels: NotificationCenterLabels = {
  title: "Notifications", unread: "unread", markPageRead: "Mark all on this page as read", pageActions: "Current page notification actions", selectPage: "Select this page", markSelectedRead: "Mark selected as read", markSelectedUnread: "Mark selected as unread",
  loadingFailed: "Notifications could not be loaded", retryLoading: "Retry loading notifications", emptyTitle: "No notifications", emptyDescription: "New updates will appear here.", pageFailed: "Page could not be loaded", actionFailed: "Notification action failed", retryRequest: "Retry notification request", pages: "Notification pages",
  updating: "Updating notifications…", loading: "Loading notifications…", contextChanged: "Notifications changed. The pending action was cancelled.", actionCompleted: "Notification action completed.", invalidPage: "The response did not match the requested page. Retry to load notifications.", requestFailed: "The request failed. Try again.",
  unreadSummary: (count, formatted) => `${formatted} unread ${count === 1 ? "notification" : "notifications"} on this page`,
  pageSummary: (count, formatted, page, pageCount) => `${formatted} ${count === 1 ? "notification" : "notifications"} on this page${pageCount === undefined ? "" : ` · Page ${page} of ${pageCount}`}`,
  selectionSummary: count => `${count} selected on this page. Bulk actions exclude other pages and unavailable items.`, pageLoaded: page => `Page ${page} loaded.`,
  readCompleted: (count, formatted, read) => `${formatted} ${count === 1 ? "notification" : "notifications"} marked as ${read ? "read" : "unread"}.`,
};
class InvalidNotificationPageError extends Error {}
type CenterFailure = { key: "invalidPage" | "requestFailed" } | { message: string };
type CenterNote = { key: "contextChanged" | "actionCompleted" } | { key: "pageLoaded"; page: number } | { key: "readCompleted"; count: number; read: boolean };

export interface NotificationCenterProps extends NotificationPage {
  /** Change for account, workspace, filter, or other security/context boundaries. */
  contextKey: string;
  /** Change when fresh host data supersedes an in-flight request. */
  revision?: string | number;
  title?: string;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  /** Persist/prepare only. Commit client state in onCommit after the stale-result guard. */
  onOperation: (operation: NotificationOperation, context: NotificationRequestContext) => Promise<void>;
  onCommit: (operation: NotificationOperation) => void;
  onLoadPage: (page: number, context: NotificationRequestContext) => Promise<NotificationPage>;
  onPageLoaded: (result: NotificationPage) => void;
  labels?: Partial<NotificationCenterLabels>;
  dir?: "ltr" | "rtl" | "auto";
}
type Task = { type: "page"; page: number } | { type: "operation"; operation: NotificationOperation };

function dataIdentity(groups: readonly NotificationGroup[]) {
  return groups.map(group => [group.id, group.items.map(item => [item.id, item.read, item.readOnlyReason, item.actions?.map(action => [action.id, action.unavailable])])]);
}

/** Selection and every bulk action apply only to eligible items on the visible page. */
export function NotificationCenter({ groups, page, pageCount, contextKey, revision = 0, title, disabled = false, loading = false, error, onOperation, onCommit, onLoadPage, onPageLoaded, labels: overrides, dir: suppliedDir }: NotificationCenterProps) {
  const labels = useComponentLabels("notificationCenter", defaultLabels, overrides);
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const { formatNumber } = useLocaleFormatters();
  const errorMessage = (failure: CenterFailure) => "message" in failure ? failure.message : labels[failure.key].trim() ? labels[failure.key] : defaultLabels[failure.key];
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const focused = useRef<HTMLElement | null>(null);
  const request = useRef<AbortController | null>(null);
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [pending, setPending] = useState<Task | null>(null);
  const [failure, setFailure] = useState<{ task: Task; feedback: CenterFailure } | null>(null);
  const [note, setNote] = useState<CenterNote | null>(null);
  const items = groups.flatMap(group => group.items);
  const eligible = disabled ? [] : items.filter(item => !item.readOnlyReason);
  const selectedIds = selected.filter(id => eligible.some(item => item.id === id));
  const unreadIds = eligible.filter(item => !item.read).map(item => item.id);
  const pageUnreadCount = items.filter(item => !item.read).length;
  const requestKey = JSON.stringify([contextKey, revision, page, pageCount, disabled, dataIdentity(groups)]);
  const committedKey = useRef(requestKey);
  const scopeKey = JSON.stringify([contextKey, page]);
  const previousScope = useRef(scopeKey);
  const previousContext = useRef(contextKey);
  const busy = pending !== null || loading;

  useLayoutEffect(() => {
    committedKey.current = requestKey;
    if (request.current) {
      request.current.abort(); request.current = null; setPending(null);
      setNote({ key: "contextChanged" });
    }
    setFailure(null);
    if (previousScope.current !== scopeKey) {
      previousScope.current = scopeKey; setSelected([]);
    } else setSelected(current => current.filter(id => eligible.some(item => item.id === id)));
    if (previousContext.current !== contextKey) { previousContext.current = contextKey; setNote(null); }
  }, [requestKey, scopeKey]);
  useLayoutEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  useLayoutEffect(() => {
    const last = focused.current;
    if (last && (!last.isConnected || last.matches(":disabled")) && (document.activeElement === document.body || document.activeElement === last)) {
      heading.current?.focus(); focused.current = heading.current;
    }
  });

  function allowed(task: Task) {
    if (disabled || loading) return false;
    if (task.type === "page") return task.page >= 1 && task.page <= Math.max(1, pageCount);
    const operation = task.operation;
    if (operation.type === "read") return operation.ids.length > 0 && operation.ids.every(id => eligible.some(item => item.id === id));
    return items.some(item => item.id === operation.notificationId && item.actions?.some(action => action.id === operation.actionId && !action.unavailable));
  }
  async function run(task: Task) {
    if (request.current || !allowed(task)) return;
    const controller = new AbortController();
    const key = requestKey;
    request.current = controller; setPending(task); setNote(null);
    const context = { signal: controller.signal, contextKey };
    try {
      const result = task.type === "page" ? await onLoadPage(task.page, context) : await onOperation(task.operation, context);
      if (controller.signal.aborted || request.current !== controller || committedKey.current !== key) return;
      if (task.type === "page" && (!result || result.page !== task.page || !Number.isInteger(result.pageCount) || result.pageCount < 0 || result.page > Math.max(1, result.pageCount))) {
        throw new InvalidNotificationPageError();
      }
      request.current = null; setPending(null); setFailure(null);
      if (task.type === "page" && result) {
        onPageLoaded(result); setNote({ key: "pageLoaded", page: result.page });
      } else if (task.type === "operation") {
        onCommit(task.operation);
        setNote(task.operation.type === "read" ? { key: "readCompleted", count: task.operation.ids.length, read: task.operation.read } : { key: "actionCompleted" });
      }
    } catch (cause: unknown) {
      if (controller.signal.aborted || request.current !== controller || committedKey.current !== key) return;
      request.current = null; setPending(null);
      setFailure({ task, feedback: cause instanceof InvalidNotificationPageError ? { key: "invalidPage" } : cause instanceof Error && cause.message.trim() ? { message: cause.message } : { key: "requestFailed" } });
    }
  }
  function mark(ids: readonly string[], read: boolean) { void run({ type: "operation", operation: { type: "read", ids: [...ids], read } }); }
  const selectionState = selectedIds.length === 0 ? false : selectedIds.length === eligible.length ? true : "indeterminate";
  const noteText = note === null ? "" : note.key === "pageLoaded" ? labels.pageLoaded(formatNumber(note.page)) : note.key === "readCompleted" ? labels.readCompleted(note.count, formatNumber(note.count), note.read) : labels[note.key];

  return <LocaleDirectionProvider dir={dir}><section dir={dir} className="pk-notification-center" aria-labelledby={headingId} onFocusCapture={event => { if (event.target instanceof HTMLElement) focused.current = event.target; }} onBlurCapture={event => {
    if (event.relatedTarget !== null) focused.current = null;
    else {
      const previous = focused.current;
      queueMicrotask(() => {
        if (focused.current === previous && previous?.isConnected && previous.ownerDocument.activeElement !== previous) focused.current = null;
      });
    }
  }}>
    <header className="pk-notification-header">
      <span className="pk-notification-header-icon" aria-hidden="true"><InboxIcon size="lg" /></span>
      <div className="pk-notification-header-content">
        <div className="pk-notification-heading-row"><h2 id={headingId} ref={heading} tabIndex={-1} className="pk-notification-center-heading">{title ?? labels.title}</h2><span className="pk-notification-unread-summary"><UnreadIndicator count={pageUnreadCount} label={labels.unreadSummary(pageUnreadCount, formatNumber(pageUnreadCount))} /><span className="pk-notification-unread-label" aria-hidden="true">{labels.unread}</span></span></div>
        <p className="pk-notification-context">{labels.pageSummary(items.length, formatNumber(items.length), formatNumber(page), pageCount > 0 ? formatNumber(pageCount) : undefined)}</p>
      </div>
      <IconButton className="pk-notification-mark-page" label={labels.markPageRead} variant="outline" disabled={disabled || unreadIds.length === 0} aria-disabled={busy || undefined} onClick={() => { if (!busy) mark(unreadIds, true); }}><CheckIcon size="sm" /></IconButton>
    </header>
    <div className="pk-notification-toolbar" role="group" aria-label={labels.pageActions}>
      <div className="pk-notification-selection"><Checkbox label={labels.selectPage} checked={selectionState} disabled={disabled || eligible.length === 0} aria-disabled={busy || undefined} onCheckedChange={checked => { if (!busy) setSelected(checked === true ? eligible.map(item => item.id) : []); }} /></div>
      {selectedIds.length > 0 ? <div className="pk-notification-selection-actions">
        <IconButton label={labels.markSelectedRead} disabled={disabled || selectedIds.length === 0} aria-disabled={busy || undefined} onClick={() => { if (!busy) mark(selectedIds, true); }}><CheckIcon size="sm" /></IconButton>
        <IconButton label={labels.markSelectedUnread} disabled={disabled || selectedIds.length === 0} aria-disabled={busy || undefined} onClick={() => { if (!busy) mark(selectedIds, false); }}><MailIcon size="sm" /></IconButton>
      </div> : null}
      <p className="pk-notification-scope">{labels.selectionSummary(formatNumber(selectedIds.length))}</p>
    </div>
    {error ? <ActionMessage tone="error" heading={labels.loadingFailed} actions={<Button size="sm" variant="outline" disabled={disabled} aria-disabled={busy || undefined} onClick={() => { if (!busy) void run({ type: "page", page }); }}>{labels.retryLoading}</Button>}>{error}</ActionMessage> : null}
    <div aria-busy={busy || undefined}>
      {items.length ? <NotificationList groups={groups} selectedIds={selectedIds} disabled={disabled} busy={busy} onSelectionChange={(id, checked) => setSelected(current => checked ? [...new Set([...current, id])] : current.filter(value => value !== id))} onReadChange={(id, read) => mark([id], read)} onAction={(notificationId, actionId) => { void run({ type: "operation", operation: { type: "action", notificationId, actionId } }); }} /> : !loading && !error && !pending ? <EmptyState title={labels.emptyTitle} description={labels.emptyDescription} icon={<InboxIcon />} size="sm" /> : null}
    </div>
    {failure ? <ActionMessage tone="error" heading={failure.task.type === "page" ? labels.pageFailed : labels.actionFailed} actions={<Button size="sm" variant="outline" disabled={disabled} aria-disabled={busy || undefined} onClick={() => { if (!busy) void run(failure.task); }}>{labels.retryRequest}</Button>}>{errorMessage(failure.feedback)}</ActionMessage> : null}
    <footer className="pk-notification-footer">
      <p className="pk-notification-note" role="status" aria-atomic="true">{busy ? <><Spinner size="sm" aria-hidden="true" /> {pending?.type === "operation" ? labels.updating : labels.loading}</> : noteText}</p>
      <Pagination page={page} pageCount={pageCount} label={labels.pages} aria-disabled={busy || undefined} disabled={disabled} onPageChange={next => { if (!busy) void run({ type: "page", page: next }); }} />
    </footer>
  </section></LocaleDirectionProvider>;
}
