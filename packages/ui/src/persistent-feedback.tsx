"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Button } from "./button.js";
import { IconButton } from "./icon-button.js";
import { classes } from "./classes.js";
import { ActionMessage, Badge, Spinner, type ActionMessageTone } from "./feedback.js";
import { ClockIcon, KeyRoundIcon, RotateCcwIcon, XIcon } from "./icons.js";
import { WifiIcon } from "./icons-technology.js";
import { LocaleDirectionProvider, useComponentLabels, useLocaleDirection, useLocaleFormatters } from "./localization.js";

export const defaultPersistentBannerLabels = {
  dismiss: "Dismiss notice", pending: (action: string) => `${action} in progress.`, completed: (action: string) => `${action} completed.`,
  failed: "The request failed. Please try again.", failureAnnouncement: (message: string) => `Action failed. ${message}`,
  failedHeading: "Action could not be completed", retry: "Retry action",
};
export type PersistentBannerLabels = typeof defaultPersistentBannerLabels;
export const defaultConnectionStatusLabels = { offline: "You are offline", reconnecting: "Reconnecting", stale: "Data may be out of date", sessionExpiring: "Your session is expiring" };
export type ConnectionStatusLabels = typeof defaultConnectionStatusLabels;
export const defaultUnreadIndicatorLabels = {
  count: (count: number, formatted: string) => `${formatted} unread ${count === 1 ? "notification" : "notifications"}`,
  capped: (formatted: string) => `${formatted}+`,
};
export type UnreadIndicatorLabels = typeof defaultUnreadIndicatorLabels;
declare module "./localization.js" {
  interface KitMessageCatalog {
    persistentBanner: PersistentBannerLabels;
    connectionStatus: ConnectionStatusLabels;
    unreadIndicator: UnreadIndicatorLabels;
  }
}

export interface FeedbackRequestContext { signal: AbortSignal; contextKey: string }
export interface BannerAction {
  id: string;
  label: string;
  /** A visible reason for denying the action. */
  unavailable?: string;
  /** Prepare work here; update current UI only in onSuccess. */
  onAction: (context: FeedbackRequestContext) => Promise<void>;
  onSuccess?: () => void;
  /** Set when success removes this banner or its focused action. */
  focusRef?: RefObject<HTMLElement | null>;
}
export interface BannerDismissal {
  label?: string;
  onDismiss: (context: FeedbackRequestContext) => Promise<void>;
  /** Remove the banner and persist dismissal only after guarded completion. */
  onDismissed: () => void;
  /** A visible focusable element outside the banner, such as the page heading. */
  focusRef: RefObject<HTMLElement | null>;
}
export interface PersistentBannerProps {
  contextKey: string;
  /** Change when the notice or its policy changes within the same context. */
  revision?: string | number;
  heading: string;
  children: ReactNode;
  tone?: ActionMessageTone;
  /** Optional decorative icon; visible text still conveys the notice's meaning. */
  icon?: ReactNode;
  actions?: readonly BannerAction[];
  dismissal?: BannerDismissal;
  /** Concise live text; the persistent content itself is not a live region. */
  announcement?: string;
  urgency?: "polite" | "assertive";
  className?: string;
  labels?: Partial<PersistentBannerLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

/** In-flow persistent information. Visibility and dismissal storage belong to the host. */
export function PersistentBanner(props: PersistentBannerProps) {
  return <PersistentBannerContent {...props} />;
}

function PersistentBannerContent({ contextKey, revision = 0, heading, children, tone = "info", icon, actions = [], dismissal, announcement = "", urgency = "polite", className, labels: overrides, dir, identityHeading }: PersistentBannerProps & { identityHeading?: string }) {
  const labels = useComponentLabels("persistentBanner", defaultPersistentBannerLabels, overrides);
  const direction = useLocaleDirection();
  const headingId = useId();
  const region = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  const controls = useRef(new Map<string, HTMLButtonElement>());
  const retry = useRef<HTMLButtonElement>(null);
  const focused = useRef<HTMLElement | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ id: string; message: string | null } | null>(null);
  const [note, setNote] = useState<{ kind: "pending" | "completed"; actionLabel: string | null } | { kind: "failed"; message: string | null } | null>(null);
  // Stable structural identity allows inline host callbacks without aborting on every render.
  const scope = JSON.stringify([contextKey, revision, identityHeading ?? heading, actions.map(action => [action.id, action.unavailable ?? ""]), Boolean(dismissal)]);
  const latestScope = useRef(scope);
  const latest = useRef({ actions, dismissal });
  latestScope.current = scope;
  latest.current = { actions, dismissal };
  useLayoutEffect(() => {
    request.current?.abort(); request.current = null;
    setPending(null); setFailure(null); setNote(null);
    return () => { request.current?.abort(); request.current = null; };
  }, [scope]);
  useLayoutEffect(() => {
    if (focused.current && !focused.current.isConnected && document.activeElement === document.body) region.current?.focus();
  });

  async function run(id: string) {
    if (request.current) return;
    const action = actions.find(item => `action:${item.id}` === id);
    const dismiss = id === "dismiss" ? dismissal : undefined;
    if ((!action && !dismiss) || action?.unavailable) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(id); setNote({ kind: "pending", actionLabel: action?.label ?? dismiss?.label ?? null });
    try {
      await (action ? action.onAction : dismiss!.onDismiss)({ signal: controller.signal, contextKey });
      if (controller.signal.aborted || request.current !== controller || latestScope.current !== scope) return;
      request.current = null; setPending(null);
      if (document.activeElement === retry.current) controls.current.get(id)?.focus();
      setFailure(null);
      setNote({ kind: "completed", actionLabel: action?.label ?? dismiss?.label ?? null });
      if (dismiss) {
        if (region.current?.contains(document.activeElement)) latest.current.dismissal?.focusRef.current?.focus();
        latest.current.dismissal?.onDismissed();
      } else {
        const current = latest.current.actions.find(item => `action:${item.id}` === id);
        if (region.current?.contains(document.activeElement)) current?.focusRef?.current?.focus();
        current?.onSuccess?.();
      }
    } catch (error: unknown) {
      if (controller.signal.aborted || request.current !== controller || latestScope.current !== scope) return;
      request.current = null; setPending(null);
      const message = error instanceof Error && error.message.trim() ? error.message : null;
      setFailure({ id, message }); setNote({ kind: "failed", message });
    }
  }

  const noteText = note?.kind === "failed" ? labels.failureAnnouncement(note.message ?? labels.failed) : note ? labels[note.kind](note.actionLabel ?? labels.dismiss) : "";
  return <LocaleDirectionProvider dir={dir}><div dir={dir ?? direction} ref={region} role="region" tabIndex={-1} aria-labelledby={headingId} className={classes("pk-persistent-banner", className)} onFocusCapture={event => { focused.current = event.target; }} onBlurCapture={event => {
    if (event.relatedTarget !== null) focused.current = null;
    else {
      const previous = focused.current;
      queueMicrotask(() => {
        if (focused.current === previous && previous?.isConnected && previous.ownerDocument.activeElement !== previous) focused.current = null;
      });
    }
  }}>
    <ActionMessage role="group" tone={tone} icon={icon} heading={<span id={headingId}>{heading}</span>} actions={actions.length || dismissal ? <>
      {actions.map(action => <span key={action.id} className="pk-banner-action">
        <Button ref={node => { if (node) controls.current.set(`action:${action.id}`, node); else controls.current.delete(`action:${action.id}`); }} variant="outline" size="sm" aria-disabled={pending !== null || Boolean(action.unavailable)} aria-busy={pending === `action:${action.id}` || undefined} aria-describedby={action.unavailable ? `${headingId}-${action.id}` : undefined} onClick={() => { void run(`action:${action.id}`); }}>
          {pending === `action:${action.id}` ? <Spinner size="sm" aria-hidden="true" /> : null}<span>{action.label}</span>
        </Button>
        {action.unavailable ? <span id={`${headingId}-${action.id}`} className="pk-banner-note">{action.unavailable}</span> : null}
      </span>)}
      {dismissal ? <IconButton ref={node => { if (node) controls.current.set("dismiss", node); else controls.current.delete("dismiss"); }} label={dismissal.label ?? labels.dismiss} variant="ghost" size="sm" aria-disabled={pending !== null} aria-busy={pending === "dismiss" || undefined} onClick={() => { void run("dismiss"); }}>{pending === "dismiss" ? <Spinner size="sm" aria-hidden="true" /> : <XIcon size="sm" />}</IconButton> : null}
    </> : undefined}>{children}</ActionMessage>
    {failure ? <ActionMessage role="group" tone="error" heading={labels.failedHeading} actions={<Button ref={retry} variant="outline" size="sm" aria-disabled={pending !== null} aria-busy={pending === failure.id || undefined} onClick={() => { void run(failure.id); }}>{labels.retry}</Button>}>{failure.message ?? labels.failed}</ActionMessage> : null}
    <span className="pk-visually-hidden" aria-live={urgency} aria-atomic="true">{announcement}{noteText ? ` ${noteText}` : ""}</span>
  </div></LocaleDirectionProvider>;
}

export type ConnectionState = "offline" | "reconnecting" | "stale" | "session-expiring";
export interface ConnectionStatusProps extends Omit<PersistentBannerProps, "heading" | "tone" | "announcement" | "children" | "labels"> {
  state: ConnectionState;
  /** Explain the application's actual save/recovery behavior; no persistence is assumed. */
  children: ReactNode;
  heading?: string;
  labels?: Partial<ConnectionStatusLabels>;
  bannerLabels?: Partial<PersistentBannerLabels>;
}
export function ConnectionStatus({ state, heading, revision = 0, children, labels: overrides, bannerLabels, ...props }: ConnectionStatusProps) {
  const labels = useComponentLabels("connectionStatus", defaultConnectionStatusLabels, overrides);
  const connectionHeadings: Record<ConnectionState, string> = { offline: labels.offline, reconnecting: labels.reconnecting, stale: labels.stale, "session-expiring": labels.sessionExpiring };
  const resolvedHeading = heading ?? connectionHeadings[state];
  const stateIcon = { offline: <WifiIcon />, reconnecting: <RotateCcwIcon />, stale: <ClockIcon />, "session-expiring": <KeyRoundIcon /> }[state];
  return <PersistentBannerContent {...props} {...(bannerLabels ? { labels: bannerLabels } : {})} identityHeading={heading ?? state} icon={props.icon === undefined ? stateIcon : props.icon} revision={JSON.stringify([revision, state])} heading={resolvedHeading} tone={state === "reconnecting" ? "info" : "warning"} announcement={resolvedHeading}>{children}</PersistentBannerContent>;
}

export interface PresenceIndicatorProps {
  state: "online" | "away" | "busy" | "offline";
  /** Visible text, including the person's name when needed. */
  label: string;
  className?: string;
  dir?: "ltr" | "rtl" | "auto";
}
export function PresenceIndicator({ state, label, className, dir }: PresenceIndicatorProps) {
  const direction = useLocaleDirection();
  return <span dir={dir ?? direction} className={classes("pk-presence-indicator", className)} data-state={state}><span className="pk-presence-dot" aria-hidden="true" />{label}</span>;
}

export interface UnreadIndicatorProps {
  count: number;
  /** Exact text alternative, useful for localization and counts above the visual cap. */
  label?: string;
  className?: string;
  labels?: Partial<UnreadIndicatorLabels>;
  dir?: "ltr" | "rtl" | "auto";
}
export function UnreadIndicator({ count, label, className, labels: overrides, dir }: UnreadIndicatorProps) {
  const labels = useComponentLabels("unreadIndicator", defaultUnreadIndicatorLabels, overrides);
  const direction = useLocaleDirection();
  const { formatNumber } = useLocaleFormatters();
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  return <span dir={dir ?? direction} className={classes("pk-unread-indicator", className)}><Badge dir="ltr" tone={safeCount ? "accent" : "neutral"} aria-hidden="true">{safeCount > 99 ? labels.capped(formatNumber(99)) : formatNumber(safeCount)}</Badge><span className="pk-visually-hidden">{label ?? labels.count(safeCount, formatNumber(safeCount))}</span></span>;
}
