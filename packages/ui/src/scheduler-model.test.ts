import { SchedulerIssueError } from "./scheduler-model.js";
import { describe, expect, it } from "vitest";
import { applySchedulerChange, expandSchedulerEvents, resolveSchedulerTime, schedulerConflicts, schedulerDays, schedulerWallTime, type SchedulerEvent } from "./scheduler-model.js";

const series: SchedulerEvent = { id: "weekly", title: "Planning", start: "2026-03-22T08:00:00Z", end: "2026-03-22T09:00:00Z", timeZone: "Europe/Vienna", recurrence: { frequency: "weekly", count: 3 } };

describe("scheduler time conversion and recurrence", () => {
  it("rejects nonexistent times and resolves both instants of repeated times", () => {
    expect(() => resolveSchedulerTime("2026-03-29T02:30", "Europe/Vienna")).toThrow("does not exist");
    expect(() => resolveSchedulerTime("2026-10-25T02:30", "Europe/Vienna")).toThrow("occurs twice");
    expect(resolveSchedulerTime("2026-10-25T02:30", "Europe/Vienna", "earlier")).toBe("2026-10-25T00:30:00.000Z");
    expect(resolveSchedulerTime("2026-10-25T02:30", "Europe/Vienna", "later")).toBe("2026-10-25T01:30:00.000Z");
    expect(resolveSchedulerTime("2026-11-19T10:00", "Asia/Kathmandu")).toBe("2026-11-19T04:15:00.000Z");
  });
  it("preserves local meeting time through a daylight-saving transition", () => {
    const occurrences = expandSchedulerEvents([series]);
    expect(occurrences.map(item => item.start)).toEqual(["2026-03-22T08:00:00.000Z", "2026-03-29T07:00:00.000Z", "2026-04-05T07:00:00.000Z"]);
    expect(occurrences.map(item => schedulerWallTime(item.start, series.timeZone).slice(11))).toEqual(["09:00", "09:00", "09:00"]);
    expect(expandSchedulerEvents([{ ...series, start: "2026-03-22T08:00:30.500Z" }])[1]!.start).toBe("2026-03-29T07:00:30.500Z");
  });
  it("cancels or replaces one occurrence without dropping the rest of the series", () => {
    const occurrenceStart = "2026-03-29T07:00:00.000Z";
    const cancelled = applySchedulerChange([series], { type: "cancel", scope: "occurrence", eventId: series.id, occurrenceStart });
    expect(expandSchedulerEvents(cancelled)).toHaveLength(2);
    expect(() => applySchedulerChange(cancelled, { type: "cancel", scope: "occurrence", eventId: series.id, occurrenceStart })).toThrow("changed");
    const replacement: SchedulerEvent = { id: "replacement", title: "Later meeting", start: "2026-03-29T10:00:00Z", end: "2026-03-29T11:00:00Z", timeZone: "Europe/Vienna" };
    const replaced = applySchedulerChange([series], { type: "save", scope: "occurrence", seriesId: series.id, occurrenceStart, event: replacement });
    expect(expandSchedulerEvents(replaced).map(item => item.event.title)).toEqual(["Planning", "Later meeting", "Planning"]);
    expect(applySchedulerChange(replaced, { type: "cancel", scope: "series", eventId: series.id })).toEqual([]);
    const renamed = applySchedulerChange(replaced, { type: "save", scope: "event", event: { ...replacement, title: "Customer meeting" } });
    expect(applySchedulerChange(renamed, { type: "cancel", scope: "series", eventId: series.id })).toEqual([]);
    expect(series.excludedStarts).toBeUndefined();
  });
  it("keeps omitted occurrence positions excluded when the entire series moves", () => {
    const cancelled = applySchedulerChange([series], { type: "cancel", scope: "occurrence", eventId: series.id, occurrenceStart: "2026-03-29T07:00:00.000Z" });
    const moved = applySchedulerChange(cancelled, { type: "save", scope: "series", event: { ...series, start: "2026-03-22T10:00:00Z", end: "2026-03-22T11:00:00Z" } });
    expect(expandSchedulerEvents(moved).map(item => item.index)).toEqual([0, 2]);
  });
  it("finds recurrence conflicts but permits adjacent events and ignores the edited occurrence", () => {
    const candidate: SchedulerEvent = { id: "new", title: "Booking", start: "2026-03-29T07:30:00Z", end: "2026-03-29T08:30:00Z", timeZone: "UTC" };
    expect(schedulerConflicts(candidate, [series])).toHaveLength(1);
    expect(schedulerConflicts(candidate, [series], { eventId: series.id, start: "2026-03-29T07:00:00Z" })).toHaveLength(0);
    expect(schedulerConflicts({ ...candidate, start: "2026-03-29T08:00:00Z" }, [series])).toHaveLength(0);
    expect(() => expandSchedulerEvents([{ ...series, recurrence: { frequency: "weekly", count: 53 } }])).toThrow("52");
    expect(schedulerConflicts({ ...candidate, start: "2026-03-29T07:00:00Z", end: "2026-03-30T19:00:00Z", recurrence: { frequency: "daily", count: 2 } }, [])).toHaveLength(1);
  });
  it("creates Monday-based periods across month boundaries", () => {
    expect(schedulerDays("2026-11-01", "week")).toEqual(["2026-10-26", "2026-10-27", "2026-10-28", "2026-10-29", "2026-10-30", "2026-10-31", "2026-11-01"]);
    expect(schedulerDays("2026-11-19", "month")).toHaveLength(42);
  });
  it("exposes a typed clock-change issue while preserving RangeError compatibility", () => {
    try { resolveSchedulerTime("2026-03-29T02:30", "Europe/Vienna"); }
    catch (error) {
      expect(error).toBeInstanceOf(RangeError);
      expect(error).toBeInstanceOf(SchedulerIssueError);
      expect((error as SchedulerIssueError).issue).toEqual({ code: "missingTime" });
      expect((error as Error).message).toContain("does not exist");
      return;
    }
    throw new Error("Expected the missing wall time to be rejected.");
  });

});
