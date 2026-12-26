import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DonutChart, Heatmap, ScatterPlot, Sparkline } from "./chart-extensions.js";
import { ExportAction, ReportingControls } from "./reporting.js";
import { Statistic } from "./statistic.js";
import { LocaleProvider } from "./localization.js";

describe("reporting localization", () => {
  it("localizes chart extensions without changing host data or formatter overrides", () => {
    const data = [{ id: "one", label: "Host measured", values: { value: 1234.5 } }, { id: "two", label: "Host missing", values: { value: null } }];
    const series = { id: "value", label: "Host series" };
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", messages: {
      charts: { missing: "Fehlt" }, chartExtensions: { total: "Summe", categories: "Kategorien", missingMeasurements: count => `Messlücken: ${count}`, observations: "Beobachtungen", cellLabel: (row, column) => `${column}: ${row}`, value: "Wert" },
    } },
    createElement(DonutChart, { title: "Donut", unit: "EUR", summary: "Host summary", data, series }),
    createElement(Sparkline, { title: "Trend", unit: "EUR", summary: "Host trend", data, series, extensionLabels: { latestMeasurement: "Local latest" } }),
    createElement(ScatterPlot, { title: "Scatter", summary: "Host observations", data: [{ id: "one", label: "Host point", x: 1234.5, y: 2469 }], xLabel: "X", yLabel: "Y", formatValue: value => `Local ${value}` }),
    createElement(Heatmap, { title: "Heat", summary: "Host grid", unit: "EUR", rows: [{ id: "row", label: "Row" }], columns: [{ id: "column", label: "Column" }], cells: [{ rowId: "row", columnId: "column", value: 1234.5 }] })));
    expect(html).toContain('aria-label="Kategorien"');
    expect(html).toContain("Summe");
    expect(html).toContain("Fehlt");
    expect(html).toContain("Messlücken: 1");
    expect(html).toContain("Local latest");
    expect(html).toContain("Beobachtungen");
    expect(html).toContain("Local 1234.5");
    expect(html).toContain("Column: Row");
    expect(html).toContain("1.234,5");
  });

  it("preserves host export messages and labels while translating complete built-in states", () => {
    const period = { label: "Host period", value: "week", options: [{ value: "week", label: "Host week" }], onValueChange: () => undefined };
    const html = renderToStaticMarkup(createElement(LocaleProvider, { dir: "rtl", messages: {
      reporting: { apply: "Anwenden", updating: "Bericht wird aktualisiert" }, exportAction: { retry: "Erneut versuchen", ready: "Datei bereit", download: "Herunterladen" },
    } },
    createElement(ReportingControls, { period, pending: true, onApply: () => undefined, dir: "ltr", label: "Local report" }),
    createElement(ExportAction, { state: { status: "error", message: "Host job failure" }, onPrepare: () => undefined }),
    createElement(ExportAction, { state: { status: "ready", href: "#download" }, onPrepare: () => undefined, labels: { download: "Local download" } })));
    expect(html).toContain('aria-label="Local report" dir="ltr"');
    expect(html).toContain("Anwenden");
    expect(html).toContain("Bericht wird aktualisiert");
    expect(html).toContain('aria-label="Erneut versuchen"');
    expect(html).toContain("Host job failure");
    expect(html).toContain("Datei bereit");
    expect(html).toContain("Local download");
  });

  it("keeps formatted statistic strings and comparison content owned by the host", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", messages: { statistic: { loadingStatus: label => `${label}: wird geladen`, missing: "Keine Daten" } } },
      createElement(Statistic, { label: "Umsatz", value: 1234.5 }),
      createElement(Statistic, { label: "Host number", value: "1 234,50 €", comparison: { direction: "up", text: "Host comparison" } }),
      createElement(Statistic, { label: "Anfragen", value: null, loading: true }),
      createElement(Statistic, { label: "Missing", value: null, missingLabel: "Local missing" })));
    expect(html).toContain("1.234,5");
    expect(html).toContain("1 234,50 €");
    expect(html).toContain("Host comparison");
    expect(html).toContain("Anfragen: wird geladen");
    expect(html).toContain("Local missing");
    const inherited = renderToStaticMarkup(createElement("section", { dir: "rtl" }, createElement(Fragment, null,
      createElement(Statistic, { label: "Count", value: 0 }), createElement(ExportAction, { state: { status: "idle" }, onPrepare: () => undefined }))));
    expect(inherited).not.toContain('dir="ltr"');
  });
});
