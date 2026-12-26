import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Calendar } from "./date-calendar.js";
import { DateField, DatePicker, DateRangePicker, TimeField } from "./date-controls.js";
import { dateRangeValidationIssue, dateRangeValidationMessage, timeValidationIssue, timeValidationMessage } from "./date-utils.js";
import { LocaleProvider } from "./localization.js";

describe("date localization", () => {
  it("does not turn invalid canonical values into valid submissions when a diagnostic translation is empty", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { messages: { dateControls: { dateIssue: () => "", timeIssue: () => "" } } },
      createElement(DateField, { label: "Date", name: "date", defaultValue: "2026-11-01", min: "2026-11-19" }),
      createElement(TimeField, { label: "Time", name: "time", defaultValue: "09:40", minuteStep: 15 })));
    expect(html).toContain('name="date" value=""');
    expect(html).toContain('name="time" value=""');
  });
  it("keeps semantic range/time errors compatible with legacy pure diagnostics", () => {
    const range = { start: "2026-11-10", end: "2026-11-12" };
    const bounds = { isDateUnavailable: (day: string) => day === "2026-11-11" };
    expect(dateRangeValidationIssue(range, bounds)).toEqual({ code: "rangeUnavailable" });
    expect(dateRangeValidationMessage(range, bounds)).toBe("The range includes an unavailable date.");
    expect(timeValidationIssue("09:40", { min: "09:30", minuteStep: 15 })).toEqual({ code: "step", minuteStep: 15, min: "09:30" });
    expect(timeValidationMessage("09:40", { min: "09:30", minuteStep: 15 })).toBe("Use 15-minute intervals from 09:30.");
  });

  it("inherits calendar locale with whole grid names and instance overrides", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: { calendar: {
      label: "Kalender", previousMonth: "Vorheriger Monat", gridLabel: (label, month) => `${month}: ${label}`,
    } } }, createElement(Calendar, { today: "2026-11-19", labels: { nextMonth: "Local next" } })));
    expect(html).toContain('aria-label="November 2026: Kalender"');
    expect(html).toContain('aria-label="Vorheriger Monat"');
    expect(html).toContain('aria-label="Local next"');
    expect(html).toContain('aria-label="Donnerstag, 19. November 2026"');
    expect(html).toContain('class="pk-calendar" dir="rtl"');
    const inherited = renderToStaticMarkup(createElement("section", { dir: "rtl" }, createElement(Calendar, { today: "2026-11-19" })));
    expect(inherited).not.toContain('dir="ltr"');
  });

  it("localizes field help and range labels without changing canonical form values", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", messages: { common: { required: "Pflichtfeld" }, dateControls: {
      dateFormatHint: "Datum im Format YYYY-MM-DD.", start: "Beginn", end: "Ende", calendar: "Datum wählen", timeFormatHint: cycle => `Uhrzeit (${cycle} Stunden).`,
    } } },
    createElement(DateField, { label: "Date", name: "date", defaultValue: "2026-11-19" }),
    createElement(TimeField, { label: "Time", name: "time", defaultValue: "15:30", hourCycle: 12 }),
    createElement(DatePicker, { label: "Picker", defaultValue: "2026-11-19", today: "2026-11-19" }),
    createElement(DateRangePicker, { label: "Range", startLabel: "Local start", required: true, today: "2026-11-19" })));
    expect(html).toContain('name="date" value="2026-11-19"');
    expect(html).toContain('name="time" value="15:30"');
    expect(html).toContain('value="3:30 PM"');
    expect(html).toContain("Datum im Format YYYY-MM-DD.");
    expect(html).toContain("Uhrzeit (12 Stunden).");
    expect(html).toContain('aria-label="Datum wählen, 19. Nov. 2026"');
    expect(html).toContain("Local start");
    expect(html).toContain("Ende");
    expect(html).toContain("Pflichtfeld");
  });
});
