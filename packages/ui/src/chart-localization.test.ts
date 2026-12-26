import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LineChart } from "./charts.js";
import { ChartDataTable, ChartTooltip } from "./chart-frame.js";
import { defaultChartAxisFormat, defaultChartFormat } from "./chart-model.js";
import { LocaleProvider } from "./localization.js";
import type { ChartLabels } from "./chart-types.js";

const data = [{ id: "one", label: "Host category", values: { count: 1234.5, missing: null } }];
const series = [{ id: "count", label: "Host metric" }, { id: "missing", label: "Host missing" }];

describe("chart localization", () => {
  it("uses provider messages and numeric formatting in charts and standalone table/tooltip helpers", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: { charts: {
      chartLabel: title => `Diagramm ${title}`, tableLabel: title => `Daten für ${title}`, category: "Kategorie", missing: "Nicht verfügbar", showTable: "Daten anzeigen", seriesHeading: (label, unit) => `${unit}: ${label}`,
    } } },
    createElement(LineChart, { title: "Revenue", unit: "EUR", data, series, dir: "ltr" }),
    createElement(ChartTooltip, { datum: data[0]!, series, unit: "EUR" }),
    createElement(ChartDataTable, { title: "Standalone", unit: "EUR", data, series })));
    expect(html).toContain('aria-label="Diagramm Revenue"');
    expect(html).toContain('aria-label="Daten für Revenue"');
    expect(html).toContain('aria-label="Daten für Standalone"');
    expect(html).toContain("Kategorie");
    expect(html).toContain("Daten anzeigen");
    expect(html).toContain("EUR: Host metric");
    expect(html).toContain("Nicht verfügbar");
    expect(html).toContain(">1.234,5</bdi>");
    expect(html).toMatch(/<figure[^>]*dir="ltr"/);
    expect(html).toContain('class="pk-chart-tooltip" dir="rtl"');
  });

  it("keeps old complete label contracts and explicit formatting above provider defaults", () => {
    const labels: ChartLabels = { loading: "L", empty: "E", missing: "M", retry: "R", showTable: "Table", legend: "Legend", instructions: "Keys", invalid: "Invalid" };
    const html = renderToStaticMarkup(createElement("section", { dir: "rtl" }, createElement(LineChart, {
      title: "Example", unit: "units", data, series, labels, categoryLabel: "Local category", formatValue: value => `Exact ${value}`,
    })));
    expect(html).not.toContain('dir="ltr"');
    expect(html).toContain("Local category");
    expect(html).toContain("Exact 1234.5");
    expect(html).toContain('aria-label="Example: data table"');
  });

  it("preserves default pure formatting and supports localized compact/scientific axes", () => {
    expect(defaultChartFormat(1234.5)).toBe("1,234.5");
    expect(defaultChartFormat(1234.5, "de-DE")).toBe("1.234,5");
    expect(defaultChartAxisFormat(1_000_000, "de-DE")).toBe(new Intl.NumberFormat("de-DE", { notation: "compact", maximumSignificantDigits: 3 }).format(1_000_000));
    expect(defaultChartAxisFormat(0.0001234, "de-DE")).toBe(new Intl.NumberFormat("de-DE", { notation: "scientific", maximumSignificantDigits: 3 }).format(0.0001234));
  });
});
