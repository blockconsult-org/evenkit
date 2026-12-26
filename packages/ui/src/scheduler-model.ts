import { addDateDays, dateOnlyToDate, parseDateOnly, parseLocalTime } from "./date-utils.js";

export type SchedulerView = "day" | "week" | "month" | "agenda";
export interface SchedulerRecurrence { frequency: "daily" | "weekly"; count: number }
export interface SchedulerEvent {
  id: string;
  title: string;
  /** Offset-bearing ISO timestamps. Recurrence preserves local time in timeZone. */
  start: string;
  end: string;
  timeZone: string;
  /** Parent series for an individually edited occurrence. Series cancellation includes it. */
  seriesId?: string;
  recurrence?: SchedulerRecurrence;
  /** Original occurrence start instants omitted from this series. */
  excludedStarts?: readonly string[];
}
export interface SchedulerOccurrence {
  id: string;
  event: SchedulerEvent;
  start: string;
  end: string;
  index: number;
}
export type SchedulerChange =
  | { type: "save"; event: SchedulerEvent; scope: "event" | "series" }
  | { type: "save"; event: SchedulerEvent; scope: "occurrence"; seriesId: string; occurrenceStart: string }
  | { type: "cancel"; eventId: string; scope: "event" | "series" }
  | { type: "cancel"; eventId: string; scope: "occurrence"; occurrenceStart: string };

const issueMessages = {
  wallTime: "Enter a valid date and time.",
  missingTime: "This local time does not exist because the clocks change. Choose another time.",
  repeatedTime: "This local time occurs twice. Choose the earlier or later occurrence.",
  timestamp: "Event timestamps must include a valid date, time, and UTC offset.",
  identity: "An event needs an ID and title.",
  endOrder: "The end must be after the start.",
  parentId: "A replacement occurrence needs a valid parent series ID.",
  replacementRepeat: "An individually edited occurrence cannot repeat. Edit the parent series instead.",
  recurrence: "Repeat an event from 2 to 52 times, daily or weekly.",
  duplicateId: "Event IDs must be unique.",
  recurrenceEnd: "A recurring event ends before it starts after a clock change.",
  staleOccurrence: "This occurrence changed. Reload the schedule and try again.",
  replacementId: "A replacement occurrence needs a new event ID and cannot repeat.",
  staleEvent: "This event changed. Reload the schedule and try again.",
  staleSeries: "This series changed. Reload the schedule and try again.",
  date: "Choose a valid calendar date.",
  timeZone: "Choose a valid display timezone.",
  requiredTitle: "Enter an event title.",
} as const;
export type SchedulerIssue = { code: keyof typeof issueMessages } | { code: "conflict"; title: string };
export function schedulerIssueMessage(issue: SchedulerIssue): string {
  return issue.code === "conflict" ? `This event overlaps ${issue.title}. Choose another time.` : issueMessages[issue.code];
}
export class SchedulerIssueError extends RangeError {
  readonly issue: SchedulerIssue;
  constructor(issue: SchedulerIssue) { super(schedulerIssueMessage(issue)); this.name = "SchedulerIssueError"; this.issue = issue; }
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(timeZone: string) {
  let value = formatters.get(timeZone);
  if (!value) {
    try { value = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); }
    catch { throw new SchedulerIssueError({ code: "timeZone" }); }
    // Avoid retaining an unbounded number of caller-provided aliases.
    if (formatters.size >= 64) formatters.clear();
    formatters.set(timeZone, value);
  }
  return value;
}

export function schedulerWallTime(instant: string | number, timeZone: string): string {
  const parts = formatter(timeZone).formatToParts(new Date(instant));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(item => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

/** Rejects missing local times; repeated times require an explicit choice. */
export function resolveSchedulerTime(wallTime: string, timeZone: string, repeated: "reject" | "earlier" | "later" = "reject"): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(wallTime) || !parseDateOnly(wallTime.slice(0, 10)) || !parseLocalTime(wallTime.slice(11))) throw new SchedulerIssueError({ code: "wallTime" });
  const approximate = Date.parse(`${wallTime}:00Z`);
  const offsets = new Set<number>();
  // Sample both sides of timezone transitions, including changes at midnight.
  for (let hours = -48; hours <= 48; hours += 6) {
    const sample = approximate + hours * 3_600_000;
    offsets.add(Date.parse(`${schedulerWallTime(sample, timeZone)}:00Z`) - sample);
  }
  const candidates = [...offsets].map(offset => approximate - offset)
    .filter(instant => schedulerWallTime(instant, timeZone) === wallTime).sort((a, b) => a - b);
  if (!candidates.length) throw new SchedulerIssueError({ code: "missingTime" });
  if (candidates.length > 1 && repeated === "reject") throw new SchedulerIssueError({ code: "repeatedTime" });
  return new Date(repeated === "later" ? candidates[candidates.length - 1]! : candidates[0]!).toISOString();
}

function instant(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !parseDateOnly(value.slice(0, 10)) || !parseLocalTime(value.slice(11, 16)) || !Number.isFinite(Date.parse(value))) throw new SchedulerIssueError({ code: "timestamp" });
  return Date.parse(value);
}

export function validateSchedulerEvent(event: SchedulerEvent): void {
  if (!event.id.trim() || !event.title.trim()) throw new SchedulerIssueError({ code: "identity" });
  if (instant(event.end) <= instant(event.start)) throw new SchedulerIssueError({ code: "endOrder" });
  formatter(event.timeZone);
  if (event.seriesId === event.id || (event.seriesId !== undefined && !event.seriesId.trim())) throw new SchedulerIssueError({ code: "parentId" });
  if (event.seriesId && event.recurrence) throw new SchedulerIssueError({ code: "replacementRepeat" });
  if (event.recurrence && (!Number.isInteger(event.recurrence.count) || event.recurrence.count < 2 || event.recurrence.count > 52 || !["daily", "weekly"].includes(event.recurrence.frequency))) throw new SchedulerIssueError({ code: "recurrence" });
  event.excludedStarts?.forEach(instant);
}

/** Bounded series expansion. Later ambiguous occurrences use the earlier offset. */
export function expandSchedulerEvents(events: readonly SchedulerEvent[], range?: { start: string; end: string }): SchedulerOccurrence[] {
  const ids = new Set<string>();
  const output: SchedulerOccurrence[] = [];
  const rangeStart = range ? instant(range.start) : -Infinity;
  const rangeEnd = range ? instant(range.end) : Infinity;
  for (const event of events) {
    validateSchedulerEvent(event);
    if (ids.has(event.id)) throw new SchedulerIssueError({ code: "duplicateId" });
    ids.add(event.id);
    const wallStart = schedulerWallTime(event.start, event.timeZone);
    const wallEnd = schedulerWallTime(event.end, event.timeZone);
    for (let index = 0; index < (event.recurrence?.count ?? 1); index++) {
      const days = index * (event.recurrence?.frequency === "weekly" ? 7 : 1);
      const shift = (wall: string) => `${addDateDays(wall.slice(0, 10), days)}${wall.slice(10)}`;
      const preserveSeconds = (resolved: string, original: string) => new Date(Date.parse(resolved) + ((Date.parse(original) % 60_000) + 60_000) % 60_000).toISOString();
      const start = index ? preserveSeconds(resolveSchedulerTime(shift(wallStart), event.timeZone, "earlier"), event.start) : new Date(event.start).toISOString();
      const end = index ? preserveSeconds(resolveSchedulerTime(shift(wallEnd), event.timeZone, "earlier"), event.end) : new Date(event.end).toISOString();
      if (Date.parse(end) <= Date.parse(start)) throw new SchedulerIssueError({ code: "recurrenceEnd" });
      if (event.excludedStarts?.some(value => Date.parse(value) === Date.parse(start))) continue;
      if (Date.parse(start) < rangeEnd && Date.parse(end) > rangeStart) output.push({ id: `${event.id}@${start}`, event, start, end, index });
    }
  }
  return output.sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.id.localeCompare(b.id));
}

export function schedulerConflicts(candidate: SchedulerEvent, events: readonly SchedulerEvent[], omittedOccurrence?: { eventId: string; start: string }): SchedulerOccurrence[] {
  const proposed = expandSchedulerEvents([candidate]);
  const overlaps = (a: SchedulerOccurrence, b: SchedulerOccurrence) => Date.parse(a.start) < Date.parse(b.end) && Date.parse(a.end) > Date.parse(b.start);
  const internal = proposed.filter((item, index) => proposed.some((other, otherIndex) => otherIndex < index && overlaps(item, other)));
  const external = expandSchedulerEvents(events.filter(event => event.id !== candidate.id)).filter(existing => {
    if (existing.event.id === omittedOccurrence?.eventId && Date.parse(existing.start) === Date.parse(omittedOccurrence.start)) return false;
    return proposed.some(next => overlaps(next, existing));
  });
  return [...internal, ...external];
}

/** Keeps cancelled/replaced occurrence positions excluded when a series moves. */
export function rebaseSchedulerExceptions(previous: SchedulerEvent, next: SchedulerEvent): SchedulerEvent {
  const base = { ...next };
  delete base.excludedStarts;
  if (!next.recurrence || !previous.excludedStarts?.length) return base;
  const original = expandSchedulerEvents([{ ...previous, excludedStarts: [] }]);
  const omitted = new Set(original.filter(item => previous.excludedStarts!.some(value => Date.parse(value) === Date.parse(item.start))).map(item => item.index));
  const excludedStarts = expandSchedulerEvents([{ ...next, excludedStarts: [] }]).filter(item => omitted.has(item.index)).map(item => item.start);
  return { ...base, excludedStarts };
}

/** Pure reference adapter. Persist atomically on the host before publishing the result. */
export function applySchedulerChange(events: readonly SchedulerEvent[], change: SchedulerChange): SchedulerEvent[] {
  if (change.type === "save") expandSchedulerEvents([change.event]);
  if (change.scope === "occurrence") {
    const seriesId = change.type === "save" ? change.seriesId : change.eventId;
    const series = events.find(event => event.id === seriesId);
    if (!series?.recurrence || !expandSchedulerEvents([series]).some(item => item.start === change.occurrenceStart)) throw new SchedulerIssueError({ code: "staleOccurrence" });
    if (change.type === "save" && (change.event.recurrence || change.event.id === seriesId || events.some(event => event.id === change.event.id))) throw new SchedulerIssueError({ code: "replacementId" });
    const next = events.map(event => event.id === seriesId ? { ...event, excludedStarts: [...(event.excludedStarts ?? []), change.occurrenceStart] } : event);
    return change.type === "save" ? [...next, { ...change.event, seriesId }] : next;
  }
  if (change.type === "cancel") {
    if (!events.some(event => event.id === change.eventId)) throw new SchedulerIssueError({ code: "staleEvent" });
    return events.filter(event => event.id !== change.eventId && (change.scope !== "series" || event.seriesId !== change.eventId));
  }
  const previous = events.find(event => event.id === change.event.id);
  if (change.scope === "series" && !previous?.recurrence) throw new SchedulerIssueError({ code: "staleSeries" });
  const saved = change.scope === "series" && previous ? rebaseSchedulerExceptions(previous, change.event) : { ...change.event, ...(previous?.seriesId ? { seriesId: previous.seriesId } : {}) };
  validateSchedulerEvent(saved);
  return [...events.filter(event => event.id !== change.event.id), saved];
}

export function schedulerDays(date: string, view: SchedulerView): string[] {
  if (!parseDateOnly(date)) throw new SchedulerIssueError({ code: "date" });
  const weekday = (dateOnlyToDate(date).getUTCDay() + 6) % 7;
  const first = view === "week" ? addDateDays(date, -weekday) : view === "month" ? `${date.slice(0, 7)}-01` : date;
  const monthStart = view === "month" ? addDateDays(first, -((dateOnlyToDate(first).getUTCDay() + 6) % 7)) : first;
  const count = view === "month" ? 42 : view === "week" ? 7 : view === "agenda" ? 30 : 1;
  return Array.from({ length: count }, (_, index) => addDateDays(monthStart, index));
}
