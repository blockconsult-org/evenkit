"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "./button.js";
import { TextField } from "./field.js";
import { SelectField } from "./select.js";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./dialog.js";
import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon, RotateCcwIcon } from "./icons.js";
import { addDateDays, addDateMonths, parseDateOnly } from "./date-utils.js";
import { SchedulerIssueError, schedulerIssueMessage, type SchedulerIssue, expandSchedulerEvents, rebaseSchedulerExceptions, resolveSchedulerTime, schedulerConflicts, schedulerDays, schedulerWallTime, type SchedulerChange, type SchedulerEvent, type SchedulerOccurrence, type SchedulerView } from "./scheduler-model.js";

import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection, type KitDirection } from "./localization.js";

export * from "./scheduler-model.js";
export interface SchedulerLabels {
  schedule: string; monthOverview: string; create: string; navigation: string; previous: string; next: string; today: string;
  date: string; view: string; displayZone: string; day: string; week: string; month: string; agenda: string;
  loading: string; retry: string; saved: string; cancelled: string; readFailed: string; saveFailed: string; validationFailed: string; changed: string;
  eventCount: (count: number, locale: string) => string; duration: (minutes: number, locale: string) => string;
  viewDay: (date: string, count: number, locale: string) => string; viewAll: (date: string, count: number, locale: string) => string;
  more: (count: number, locale: string) => string; addOn: (date: string) => string;
  emptyDay: string; emptyPeriod: string; emptyPeriodHint: string; monthHelp: string;
  edit: string; createDescription: string; apply: string; applyHint: string; occurrence: string; series: string;
  title: string; starts: string; ends: string; eventZone: string; eventZoneHint: string; repeat: string; never: string; daily: string; weekly: string;
  repeatsDaily: string; repeatsWeekly: string; occurrenceCount: string; clockOptions: string; repeatedTime: string; ask: string; earlier: string; later: string;
  confirmQuestion: (scope: "event" | "occurrence" | "series") => string; confirmCancel: string; keep: string; cancel: string; close: string; save: string;
  issue: (issue: SchedulerIssue, locale: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { scheduler: SchedulerLabels } }
const number = (value: number, locale: string) => new Intl.NumberFormat(locale, { useGrouping: false }).format(value);
const defaultLabels: SchedulerLabels = {
  schedule: "Schedule", monthOverview: "Monthly overview", create: "Create event", navigation: "Calendar navigation", previous: "Previous period", next: "Next period", today: "Today",
  date: "Calendar date", view: "Calendar view", displayZone: "Display timezone", day: "Day", week: "Week", month: "Month", agenda: "Agenda",
  loading: "Loading schedule…", retry: "Retry schedule", saved: "Event saved.", cancelled: "Event cancelled.", readFailed: "The schedule could not be read.",
  saveFailed: "The change could not be saved. Try again.", validationFailed: "Check the event details.", changed: "This event changed while you were editing. Close the editor and open the current event.",
  eventCount: (count, locale) => `${number(count, locale)} ${count === 1 ? "event" : "events"}`,
  duration: (minutes, locale) => minutes < 60 ? `${number(minutes, locale)} min` : `${number(Math.floor(minutes / 60), locale)}h${minutes % 60 ? ` ${number(minutes % 60, locale)}m` : ""}`,
  viewDay: (date, count, locale) => `View ${date}, ${number(count, locale)} ${count === 1 ? "event" : "events"}`,
  viewAll: (date, count, locale) => `View all ${number(count, locale)} events on ${date}`, more: (count, locale) => `+${number(count, locale)} more`, addOn: date => `Add event on ${date}`,
  emptyDay: "No events", emptyPeriod: "No events in this period", emptyPeriodHint: "Choose another date or create an event.", monthHelp: "Numbers show event counts. Choose a date to see its events.",
  edit: "Edit event", createDescription: "Set the booking time and choose whether it repeats.", apply: "Apply changes to", applyHint: "Edit one date or the repeating schedule.", occurrence: "This occurrence", series: "Entire series",
  title: "Event title", starts: "Starts", ends: "Ends", eventZone: "Event timezone", eventZoneHint: "Changing the display timezone leaves this booking unchanged.", repeat: "Repeat", never: "Does not repeat", daily: "Daily", weekly: "Weekly",
  repeatsDaily: "Repeats daily", repeatsWeekly: "Repeats weekly", occurrenceCount: "Number of occurrences", clockOptions: "Clock-change options", repeatedTime: "When clocks repeat a time", ask: "Ask me to choose", earlier: "Earlier occurrence", later: "Later occurrence",
  confirmQuestion: scope => `Cancel ${scope === "series" ? "this series and its edited occurrences" : "this event"}?`, confirmCancel: "Confirm cancellation", keep: "Keep event", cancel: "Cancel event", close: "Close editor", save: "Save event", issue: schedulerIssueMessage,
};
type ActionError = { kind: "issue"; issue: SchedulerIssue } | { kind: "host"; message: string } | { kind: "changed" | "saveFailed" | "validationFailed" };

export interface SchedulerProps {
  events: readonly SchedulerEvent[];
  /** Persist the change, then update events. Reject to retain the editor and show the error. */
  onChange?: (change: SchedulerChange, context: { signal: AbortSignal }) => Promise<void>;
  /** Change when switching accounts/workspaces. Old requests are then ignored. */
  contextKey?: string;
  initialDate?: string;
  initialView?: SchedulerView;
  timeZone?: string;
  defaultTimeZone?: string;
  timeZones?: readonly string[];
  onTimeZoneChange?: (zone: string) => void;
  locale?: string;
  today?: string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  allowConflicts?: boolean;
  className?: string;
  dir?: KitDirection;
  labels?: Partial<SchedulerLabels>;
}

interface Draft {
  id: string; title: string; start: string; end: string; timeZone: string;
  frequency: "none" | "daily" | "weekly"; count: number;
  repeated: "reject" | "earlier" | "later";
}

function draftFrom(event: SchedulerEvent, start = event.start, end = event.end): Draft {
  return { id: event.id, title: event.title, start: schedulerWallTime(start, event.timeZone), end: schedulerWallTime(end, event.timeZone), timeZone: event.timeZone, frequency: event.recurrence?.frequency ?? "none", count: event.recurrence?.count ?? 4, repeated: "reject" };
}

export function Scheduler({ events, onChange, contextKey = "scheduler", initialDate, initialView = "week", timeZone, defaultTimeZone = "UTC", timeZones = ["UTC", "Europe/Vienna", "America/New_York", "Asia/Tokyo"], onTimeZoneChange, locale: suppliedLocale, today, loading = false, error, onRetry, allowConflicts = false, className, dir: suppliedDirection, labels: overrides }: SchedulerProps) {
  const configuration = useLocale("en-GB");
  const inheritedDirection = useLocaleDirection();
  const locale = suppliedLocale ?? configuration.locale;
  const dir = suppliedDirection ?? inheritedDirection;
  const labels = useComponentLabels("scheduler", defaultLabels, overrides);
  const issueMessage = (issue: SchedulerIssue) => labels.issue(issue, locale).trim() || schedulerIssueMessage(issue);
  const [localZone, setLocalZone] = useState(defaultTimeZone);
  const zone = timeZone ?? localZone;
  const currentDate = today ?? schedulerWallTime(Date.now(), zone).slice(0, 10);
  const [date, setDate] = useState(initialDate && parseDateOnly(initialDate) ? initialDate : currentDate);
  const [view, setView] = useState<SchedulerView>(initialView);
  const [draftState, setDraft] = useState<Draft | null>(null);
  const [draftContext, setDraftContext] = useState(contextKey);
  const draft = draftContext === contextKey ? draftState : null;
  const [selected, setSelected] = useState<SchedulerOccurrence | null>(null);
  const [scope, setScope] = useState<"event" | "occurrence" | "series">("event");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState<ActionError | null>(null);
  const [validationFailed, setValidationFailed] = useState(false);
  const [notice, setNotice] = useState<"saved" | "cancelled" | null>(null);
  const request = useRef<AbortController | null>(null);
  const currentContext = useRef(contextKey);
  currentContext.current = contextKey;
  const errorId = useId();
  const titleId = useId();
  const newButton = useRef<HTMLButtonElement>(null);
  const lastOpener = useRef<HTMLButtonElement | null>(null);
  const dayViewRef = useRef<HTMLElement | null>(null);
  const focusDayOnView = useRef(false);

  useEffect(() => {
    if (view === "day" && focusDayOnView.current) {
      focusDayOnView.current = false;
      dayViewRef.current?.focus({ preventScroll: true });
    }
  }, [view, date]);

  useEffect(() => {
    setDraft(null); setSelected(null); setPending(false); setActionError(null);
    return () => { request.current?.abort(); request.current = null; };
  }, [contextKey]);

  const { occurrences, dataError } = useMemo(() => {
    try { return { occurrences: expandSchedulerEvents(events), dataError: null }; }
    catch (caught) { return { occurrences: [], dataError: caught instanceof SchedulerIssueError ? caught.issue : "unknown" as const }; }
  }, [events]);
  const days = schedulerDays(date, view);
  const formatDay = (day: string, long = false) => new Intl.DateTimeFormat(locale, { calendar: "gregory", timeZone: "UTC", weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short" }).format(new Date(`${day}T12:00:00Z`));
  const formatTime = (value: string) => new Intl.DateTimeFormat(locale, { calendar: "gregory", timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(new Date(value));
  const monthTitle = new Intl.DateTimeFormat(locale, { calendar: "gregory", timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(`${date}T12:00:00Z`));
  const weekday = (day: string, style: "short" | "narrow" = "short") => new Intl.DateTimeFormat(locale, { calendar: "gregory", timeZone: "UTC", weekday: style }).format(new Date(`${day}T12:00:00Z`));
  const month = (day: string) => new Intl.DateTimeFormat(locale, { calendar: "gregory", timeZone: "UTC", month: "short" }).format(new Date(`${day}T12:00:00Z`));
  const duration = (item: SchedulerOccurrence) => {
    const minutes = Math.round((Date.parse(item.end) - Date.parse(item.start)) / 60_000);
    return labels.duration(minutes, locale);
  };
  const eventDateSpan = (item: SchedulerOccurrence) => {
    const first = schedulerWallTime(item.start, zone).slice(0, 10);
    const last = schedulerWallTime(Date.parse(item.end) - 1, zone).slice(0, 10);
    return first === last ? "" : `${formatDay(first)} – ${formatDay(last)}`;
  };
  const byDay = (day: string) => occurrences.filter(item => {
    const first = schedulerWallTime(item.start, zone).slice(0, 10);
    const last = schedulerWallTime(Date.parse(item.end) - 1, zone).slice(0, 10);
    return first <= day && last >= day;
  });

  function create(day = date) {
    setDraftContext(contextKey); setValidationFailed(false);
    setSelected(null); setScope("event"); setConfirmCancel(false); setActionError(null);
    setDraft({ id: crypto.randomUUID(), title: "", start: `${day}T09:00`, end: `${day}T10:00`, timeZone: zone, frequency: "none", count: 4, repeated: "reject" });
  }
  function edit(item: SchedulerOccurrence, opener: HTMLButtonElement) {
    setDraftContext(contextKey); setValidationFailed(false);
    lastOpener.current = opener;
    setSelected(item); setScope(item.event.recurrence ? "occurrence" : "event");
    setDraft(draftFrom(item.event, item.start, item.end)); setConfirmCancel(false); setActionError(null);
  }
  function changeScope(next: "occurrence" | "series") {
    if (!selected) return;
    setScope(next); setDraft(next === "series" ? draftFrom(selected.event) : draftFrom(selected.event, selected.start, selected.end));
    setActionError(null); setConfirmCancel(false);
  }
  async function persist(change: SchedulerChange) {
    if (!onChange || request.current || draftContext !== contextKey) return;
    if (selected && JSON.stringify(events.find(event => event.id === selected.event.id)) !== JSON.stringify(selected.event)) {
      setActionError({ kind: "changed" }); return;
    }
    const controller = new AbortController(); request.current = controller;
    const key = contextKey;
    setPending(true); setActionError(null); setValidationFailed(false);
    try {
      await onChange(change, { signal: controller.signal });
      if (controller.signal.aborted || request.current !== controller || currentContext.current !== key) return;
      setDraft(null); setNotice(change.type === "save" ? "saved" : "cancelled");
    } catch (caught) {
      if (!controller.signal.aborted && request.current === controller && currentContext.current === key) setActionError(caught instanceof SchedulerIssueError ? { kind: "issue", issue: caught.issue } : caught instanceof Error && caught.message.trim() ? { kind: "host", message: caught.message } : { kind: "saveFailed" });
    } finally {
      if (request.current === controller) { request.current = null; setPending(false); }
    }
  }
  function save() {
    if (!draft) return;
    try {
      if (!draft.title.trim()) throw new SchedulerIssueError({ code: "requiredTitle" });
      const original = selected ? scope === "series" ? selected.event : selected : null;
      const resolveTime = (value: string, oldValue?: string) => oldValue && selected?.event.timeZone === draft.timeZone && schedulerWallTime(oldValue, draft.timeZone) === value && draft.repeated === "reject" ? oldValue : resolveSchedulerTime(value, draft.timeZone, draft.repeated);
      let event: SchedulerEvent = {
        id: scope === "occurrence" ? `${draft.id}@${selected!.start}:replacement` : draft.id,
        title: draft.title.trim(), timeZone: draft.timeZone,
        ...(selected?.event.seriesId ? { seriesId: selected.event.seriesId } : {}),
        start: resolveTime(draft.start, original?.start), end: resolveTime(draft.end, original?.end),
        ...(draft.frequency !== "none" && scope !== "occurrence" ? { recurrence: { frequency: draft.frequency, count: draft.count } } : {}),
      };
      if (scope === "series" && selected) event = rebaseSchedulerExceptions(selected.event, event);
      const conflicts = schedulerConflicts(event, events, scope === "occurrence" && selected ? { eventId: selected.event.id, start: selected.start } : undefined);
      if (!allowConflicts && conflicts.length) throw new SchedulerIssueError({ code: "conflict", title: conflicts[0]!.event.title });
      void persist(scope === "occurrence" && selected ? { type: "save", event, scope, seriesId: selected.event.id, occurrenceStart: selected.start } : { type: "save", event, scope: scope === "series" ? "series" : "event" });
    } catch (caught) { setValidationFailed(true); setActionError(caught instanceof SchedulerIssueError ? { kind: "issue", issue: caught.issue } : { kind: "validationFailed" }); }
  }
  function cancelEvent() {
    if (!selected || !draft) return;
    void persist(scope === "occurrence" ? { type: "cancel", eventId: selected.event.id, scope, occurrenceStart: selected.start } : { type: "cancel", eventId: selected.event.id, scope: scope === "series" ? "series" : "event" });
  }
  function navigate(direction: number) {
    setDate(current => view === "month" ? addDateMonths(current, direction) : addDateDays(current, direction * (view === "week" ? 7 : view === "agenda" ? 30 : 1)));
  }
  function openDay(day: string) { focusDayOnView.current = true; setDate(day); setView("day"); }
  const unavailable = loading || !!error || !!dataError;
  const zones = [...new Set([zone, draft?.timeZone ?? zone, ...timeZones])].map(value => ({ value, label: value.replaceAll("_", " ") }));
  const displayedDays = view === "agenda" ? days.filter(day => byDay(day).length > 0) : days;
  const periodDays = view === "month" ? days.filter(day => day.slice(0, 7) === date.slice(0, 7)) : days;
  const periodCount = new Set(periodDays.flatMap(day => byDay(day).map(item => item.id))).size;

  const dataErrorMessage = !dataError ? "" : dataError === "unknown" ? labels.readFailed : issueMessage(dataError);
  const actionErrorMessage = !actionError ? "" : actionError.kind === "issue" ? issueMessage(actionError.issue) : actionError.kind === "host" ? actionError.message : labels[actionError.kind].trim() || defaultLabels[actionError.kind];
  return <LocaleDirectionProvider dir={dir}><section dir={dir} className={`pk-scheduler ${className ?? ""}`} aria-labelledby={titleId}>
    <header className="pk-scheduler-header">
      <div className="pk-scheduler-heading">
        <span className="pk-scheduler-eyebrow">{labels.schedule}</span>
        <h2 id={titleId}>{view === "day" ? formatDay(date, true) : monthTitle}</h2>
        {!unavailable && <p>
          {view !== "day" && <>{view === "month" ? labels.monthOverview : <bdi>{formatDay(days[0]!)} – {formatDay(days[days.length - 1]!)}</bdi>}<span aria-hidden="true"> · </span></>}
          {labels.eventCount(periodCount, locale)}
        </p>}
      </div>
      {onChange && <Button ref={newButton} startIcon={<PlusIcon />} disabled={unavailable} onClick={() => { lastOpener.current = newButton.current; create(); }}>{labels.create}</Button>}
    </header>
    <div className="pk-scheduler-controls">
      <div className="pk-scheduler-navigation" role="group" aria-label={labels.navigation}><Button variant="ghost" size="sm" shape="icon" aria-label={labels.previous} onClick={() => navigate(-1)}><ChevronLeftIcon /></Button><Button variant="ghost" size="sm" onClick={() => setDate(currentDate)}>{labels.today}</Button><Button variant="ghost" size="sm" shape="icon" aria-label={labels.next} onClick={() => navigate(1)}><ChevronRightIcon /></Button></div>
      <TextField fieldClassName="pk-scheduler-date-control" label={labels.date} controlSize="sm" type="date" value={date} onChange={event => { if (parseDateOnly(event.target.value)) setDate(event.target.value); }} />
      <SelectField fieldClassName="pk-scheduler-view-control" label={labels.view} controlSize="sm" value={view} onValueChange={value => setView(value as SchedulerView)} options={[{ value: "day", label: labels.day }, { value: "week", label: labels.week }, { value: "month", label: labels.month }, { value: "agenda", label: labels.agenda }]} />
      <SelectField fieldClassName="pk-scheduler-zone-control" label={labels.displayZone} controlSize="sm" value={zone} options={zones} onValueChange={value => { setLocalZone(value); onTimeZoneChange?.(value); }} />
    </div>
    <p className="pk-scheduler-notice" role="status">{notice ? labels[notice] : ""}</p>
    {loading ? <p className="pk-scheduler-state" role="status">{labels.loading}</p> : error || dataError ? <div className="pk-scheduler-state" role="alert">{error || dataErrorMessage}{onRetry && <Button onClick={onRetry}>{labels.retry}</Button>}</div> : <div className="pk-scheduler-calendar" data-view={view}>
      {view === "month" && <div className="pk-scheduler-weekdays" aria-hidden="true">{days.slice(0, 7).map(day => <span key={day}><span>{weekday(day)}</span><span data-compact="">{weekday(day, "narrow")}</span></span>)}</div>}
      <div className="pk-scheduler-days" data-view={view}>
      {displayedDays.map(day => { const items = byDay(day); const limit = view === "month" ? 3 : view === "week" ? 4 : items.length; return <section key={day} ref={view === "day" ? dayViewRef : undefined} tabIndex={view === "day" ? -1 : undefined} className="pk-scheduler-day" data-today={day === currentDate || undefined} data-outside={view === "month" && day.slice(0, 7) !== date.slice(0, 7) || undefined} data-empty={!items.length || undefined} aria-label={formatDay(day, true)}>
        <h3 className="pk-scheduler-day-heading">{view === "month" ? <button type="button" className="pk-scheduler-day-open" aria-label={labels.viewDay(formatDay(day, true), items.length, locale)} onClick={() => openDay(day)}><time dateTime={day}>{number(Number(day.slice(8)), locale)}</time>{items.length > 0 && <span className="pk-scheduler-month-count" aria-hidden="true">{number(items.length, locale)}</span>}</button> : <><span>{weekday(day)}{view === "agenda" && <span className="pk-scheduler-day-month"> · {month(day)}</span>}</span><time dateTime={day}>{number(Number(day.slice(8)), locale)}</time>{day === currentDate && <span className="pk-scheduler-today-label">{labels.today}</span>}</>}</h3>
        {items.length ? <ul>{items.slice(0, limit).map(item => <li key={item.id}><button type="button" className="pk-scheduler-event" onClick={event => edit(item, event.currentTarget)}><span className="pk-scheduler-event-time"><bdi dir="ltr"><time dateTime={item.start}>{formatTime(item.start)}</time><span className="pk-scheduler-event-end"> – <time dateTime={item.end}>{formatTime(item.end)}</time></span></bdi></span><span className="pk-scheduler-event-details"><strong>{item.event.title}</strong>{eventDateSpan(item) && <span className="pk-scheduler-event-span">{eventDateSpan(item)}</span>}{item.event.recurrence && <span className="pk-scheduler-event-repeat"><RotateCcwIcon aria-hidden="true" />{item.event.recurrence.frequency === "weekly" ? labels.weekly : labels.daily}</span>}</span><span className="pk-scheduler-event-duration">{duration(item)}</span><ChevronRightIcon className="pk-scheduler-event-arrow" aria-hidden="true" /></button></li>)}{items.length > limit && <li><button type="button" className="pk-scheduler-more" aria-label={labels.viewAll(formatDay(day, true), items.length, locale)} onClick={() => openDay(day)}>{labels.more(items.length - limit, locale)}<ChevronRightIcon aria-hidden="true" /></button></li>}</ul> : <p className="pk-scheduler-empty">{labels.emptyDay}</p>}
        {onChange && view === "day" && <Button variant="ghost" onClick={event => { lastOpener.current = event.currentTarget; create(day); }}>{labels.addOn(formatDay(day))}</Button>}
      </section>; })}
      </div>
      {view === "month" && <p className="pk-scheduler-month-help">{labels.monthHelp}</p>}
      {view === "agenda" && !displayedDays.length && <div className="pk-scheduler-state"><CalendarDaysIcon aria-hidden="true" /><strong>{labels.emptyPeriod}</strong><p>{labels.emptyPeriodHint}</p></div>}
    </div>}
    <Dialog open={draft !== null} onOpenChange={open => { if (!open && !pending) setDraft(null); }}>
      <DialogContent size="md" className="pk-scheduler-dialog" onCloseAutoFocus={event => { event.preventDefault(); const target = lastOpener.current; (target?.isConnected ? target : newButton.current)?.focus(); }}>
        <DialogHeader><DialogTitle>{selected ? labels.edit : labels.create}</DialogTitle>
        <DialogDescription>{selected ? selected.event.title : labels.createDescription}</DialogDescription></DialogHeader>
        {draft && <form className="pk-scheduler-form" onSubmit={event => { event.preventDefault(); save(); }} aria-describedby={actionError ? errorId : undefined}>
          {selected && <div className="pk-scheduler-edit-summary"><span className="pk-scheduler-edit-date"><strong>{number(Number(schedulerWallTime(selected.start, selected.event.timeZone).slice(8, 10)), locale)}</strong><span>{month(schedulerWallTime(selected.start, selected.event.timeZone).slice(0, 10))}</span></span><div><strong>{new Intl.DateTimeFormat(locale, { calendar: "gregory", timeZone: selected.event.timeZone, weekday: "long" }).format(new Date(selected.start))}<span> · {duration(selected)}</span></strong><span>{new Intl.DateTimeFormat(locale, { calendar: "gregory", timeZone: selected.event.timeZone, hour: "2-digit", minute: "2-digit" }).format(new Date(selected.start))} · {selected.event.timeZone.replaceAll("_", " ")}</span>{selected.event.recurrence && <span className="pk-scheduler-edit-repeat"><RotateCcwIcon aria-hidden="true" />{selected.event.recurrence.frequency === "weekly" ? labels.repeatsWeekly : labels.repeatsDaily}</span>}</div></div>}
          <fieldset disabled={pending || !onChange}>
            {selected?.event.recurrence && <SelectField label={labels.apply} hint={labels.applyHint} value={scope} onValueChange={value => changeScope(value as "occurrence" | "series")} options={[{ value: "occurrence", label: labels.occurrence }, { value: "series", label: labels.series }]} />}
            <TextField label={labels.title} value={draft.title} required maxLength={200} onChange={event => setDraft({ ...draft, title: event.target.value })} />
            <div className="pk-scheduler-form-times"><TextField label={labels.starts} type="datetime-local" value={draft.start} required aria-invalid={validationFailed || undefined} aria-describedby={validationFailed ? errorId : undefined} onChange={event => setDraft({ ...draft, start: event.target.value })} />
            <TextField label={labels.ends} type="datetime-local" value={draft.end} required aria-invalid={validationFailed || undefined} aria-describedby={validationFailed ? errorId : undefined} onChange={event => setDraft({ ...draft, end: event.target.value })} /></div>
            <SelectField label={labels.eventZone} hint={labels.eventZoneHint} value={draft.timeZone} options={zones} onValueChange={value => setDraft({ ...draft, timeZone: value })} />
            {scope !== "occurrence" && !selected?.event.seriesId && <><SelectField label={labels.repeat} value={draft.frequency} options={[{ value: "none", label: labels.never }, { value: "daily", label: labels.daily }, { value: "weekly", label: labels.weekly }]} onValueChange={value => setDraft({ ...draft, frequency: value as Draft["frequency"] })} />
              {draft.frequency !== "none" && <TextField label={labels.occurrenceCount} type="number" min={2} max={52} required value={draft.count} onChange={event => setDraft({ ...draft, count: Number(event.target.value) })} />}</>}
            <details className="pk-scheduler-clock-options"><summary>{labels.clockOptions}</summary><SelectField label={labels.repeatedTime} value={draft.repeated} options={[{ value: "reject", label: labels.ask }, { value: "earlier", label: labels.earlier }, { value: "later", label: labels.later }]} onValueChange={value => setDraft({ ...draft, repeated: value as Draft["repeated"] })} /></details>
          </fieldset>
          {actionError && <p role="alert" id={errorId}>{actionErrorMessage}</p>}
          {confirmCancel ? <div className="pk-scheduler-confirm"><p>{labels.confirmQuestion(scope)}</p><Button variant="destructive" loading={pending} onClick={cancelEvent}>{labels.confirmCancel}</Button><Button variant="outline" disabled={pending} onClick={() => setConfirmCancel(false)}>{labels.keep}</Button></div> : <div className="pk-scheduler-form-actions">
            {selected && onChange && <Button variant="ghost" className="pk-scheduler-cancel" disabled={pending} onClick={() => setConfirmCancel(true)}>{labels.cancel}</Button>}
            <span className="pk-scheduler-action-spacer" />
            <Button variant="outline" disabled={pending} onClick={() => setDraft(null)}>{labels.close}</Button>
            {onChange && <Button type="submit" loading={pending}>{labels.save}</Button>}
          </div>}
        </form>}
      </DialogContent>
    </Dialog>
  </section></LocaleDirectionProvider>;
}
