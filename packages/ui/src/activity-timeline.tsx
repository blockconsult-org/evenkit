"use client";

import { useId, useRef, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Button } from "./button.js";
import { classes } from "./classes.js";
import { ActionMessage, Spinner } from "./feedback.js";
import { Avatar } from "./foundations.js";
import { FormattedTimestamp } from "./formatting.js";
import { RotateCcwIcon } from "./icons.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";

export const defaultActivityTimelineLabels = {
  label: "Activity", empty: "No activity yet.", pending: "Pending", failed: "Action failed.", retryAction: "Retry action",
  retryActor: (actor: string) => `Retry action by ${actor}`, errorHeading: "Activity could not be loaded", retry: "Retry activity", loading: "Loading activity…",
};
export type ActivityTimelineLabels = typeof defaultActivityTimelineLabels;
declare module "./localization.js" { interface KitMessageCatalog { activityTimeline: ActivityTimelineLabels } }

export interface ActivityEvent {
  id: string;
  actor: string;
  avatarSrc?: string;
  action: ReactNode;
  /** An ISO timestamp with Z or a numeric offset, never a date-only value. */
  timestamp: string;
  detail?: ReactNode;
  state?: "complete" | "pending" | "error";
  onRetry?: () => void;
}
export interface ActivityGroup { id: string; label: string; events: readonly ActivityEvent[] }
export interface ActivityTimelineProps extends Omit<ComponentPropsWithoutRef<"section">, "children"> {
  groups: readonly ActivityGroup[];
  timeZone: string;
  locale?: string;
  label?: string;
  loading?: boolean;
  error?: ReactNode;
  onRetry?: () => void;
  emptyMessage?: ReactNode;
  labels?: Partial<ActivityTimelineLabels>;
}

/** Events remain in the host's order; grouping and pagination are application-owned. */
export function ActivityTimeline({ groups, timeZone, locale: suppliedLocale, label, loading = false, error, onRetry, emptyMessage, labels: overrides, className, tabIndex = -1, dir, ...props }: ActivityTimelineProps) {
  const labels = useComponentLabels("activityTimeline", defaultActivityTimelineLabels, overrides);
  const localeConfig = useLocale();
  const locale = suppliedLocale ?? localeConfig.locale;
  const direction = useLocaleDirection();
  const id = useId();
  const timeline = useRef<HTMLElement>(null);
  const hasEvents = groups.some(group => group.events.length > 0);
  return <LocaleDirectionProvider dir={dir}><section {...props} dir={dir ?? direction} ref={timeline} tabIndex={tabIndex} className={classes("pk-activity-timeline", className)} aria-label={label ?? labels.label}>
    <div aria-busy={loading}>
      {groups.filter(group => group.events.length).map((group, index) => <section className="pk-activity-group" key={group.id} aria-labelledby={`${id}-${index}`}>
        <h3 id={`${id}-${index}`} className="pk-activity-group-heading"><bdi>{group.label}</bdi></h3>
        <ol className="pk-activity-list">{group.events.map(event => <li className="pk-activity-event" key={event.id} tabIndex={-1} data-state={event.state ?? "complete"}>
          <div className="pk-activity-avatar"><Avatar name={event.actor} {...(event.avatarSrc ? { src: event.avatarSrc } : {})} size="sm" decorative /></div>
          <div className="pk-activity-content">
            <p className="pk-activity-summary"><bdi><strong><bdi>{event.actor}</bdi></strong> {event.action}</bdi></p>
            <FormattedTimestamp className="pk-activity-time" value={event.timestamp} options={{ timeZone, locale, dateStyle: "medium", timeStyle: "short" }} />
            {event.detail ? <div className="pk-activity-detail">{typeof event.detail === "string" ? <bdi>{event.detail}</bdi> : event.detail}</div> : null}
            {event.state === "pending" ? <p className="pk-activity-state" role="status"><Spinner size="sm" aria-hidden="true" />{labels.pending}</p> : event.state === "error" ? <div className="pk-activity-state" role="alert"><bdi>{labels.failed}</bdi>{event.onRetry ? <Button size="sm" variant="outline" startIcon={<RotateCcwIcon size="sm" />} onClick={click => { click.currentTarget.closest("li")?.focus(); event.onRetry?.(); }} aria-label={labels.retryActor(event.actor)}>{labels.retryAction}</Button> : null}</div> : null}
          </div>
        </li>)}</ol>
      </section>)}
      {!hasEvents && !loading && !error ? <p className="pk-activity-empty">{emptyMessage === undefined ? labels.empty : emptyMessage}</p> : null}
    </div>
    {error ? <ActionMessage tone="error" heading={labels.errorHeading} {...(onRetry ? { actions: <Button variant="outline" size="sm" onClick={() => { timeline.current?.focus({ preventScroll: true }); onRetry(); }}>{labels.retry}</Button> } : {})}>{error}</ActionMessage> : null}
    <div className="pk-activity-loading" role="status">{loading ? <><Spinner size="sm" aria-hidden="true" />{labels.loading}</> : null}</div>
  </section></LocaleDirectionProvider>;
}
