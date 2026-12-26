import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "@evenkit/ui";
import { DashboardBlock, type DashboardBlockProps } from "../registry/blocks/dashboard.js";
import { RecordDetail } from "../registry/blocks/record-detail.js";
import { RecordWorkflow, type WorkflowRecord } from "../registry/blocks/record-workflow.js";

const record: WorkflowRecord = { id: "host", name: "Host project", notes: "Host notes", status: "draft" };
const dashboard: DashboardBlockProps = {
  title: "Host report", statistics: [{ id: "value", label: "Host amount", value: 1234.5 }],
  controls: { period: { label: "Host period", value: "month", options: [{ value: "month", label: "Host month" }], onValueChange: () => undefined } },
};

describe("registry record localization", () => {
  it("scopes dashboard defaults and numeric formatting while preserving host props", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: {
      dashboardBlock: { summary: "Zusammenfassung", activity: "Aktivität" },
    } }, createElement(DashboardBlock, { ...dashboard, dir: "ltr", labels: { summary: "Local summary" }, activity: { groups: [], timeZone: "UTC" } })));
    expect(html).toContain('aria-label="Local summary"');
    expect(html).toContain("1.234,5");
    expect(html).toContain("Host amount");
    expect(html).toContain("Host period");
    expect(html).toContain("Aktivität");
    expect(html).toContain('dir="ltr"');
  });

  it("translates reusable record names without changing stored data or explicit labels", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: {
      recordDetail: { details: name => `Details zu ${name}`, edit: "Projekt bearbeiten", overview: "Übersicht", missing: "Nicht angegeben" },
      recordWorkflow: { title: "Projekte", create: "Projekt erstellen", draft: "Entwurf", noNotes: "Keine Notizen" },
    } }, createElement(RecordDetail, { record, metadata: [{ id: "owner", label: "Host owner", value: null }], activity: [], timeZone: "UTC", onSave: async () => record, onBack: () => undefined, backLabel: "Local back" }),
    createElement(RecordWorkflow, { records: [record], onSave: async () => record })));
    expect(html).toContain('aria-label="Details zu Host project"');
    expect(html).toContain('aria-label="Local back"');
    expect(html).toContain('aria-label="Projekt bearbeiten"');
    expect(html).toContain("Nicht angegeben");
    expect(html).toContain("Host notes");
    expect(html).toContain("Host owner");
    expect(html).toContain("Projekt erstellen");
    expect(html).toContain("Entwurf");
  });

  it("preserves provider-free defaults and native direction inheritance", () => {
    const html = renderToStaticMarkup(createElement(RecordWorkflow, { records: [], onSave: async () => record }));
    expect(html).toContain("Projects");
    expect(html).toContain("Create your first project");
    expect(html).not.toContain('dir="ltr"');
    const report = renderToStaticMarkup(createElement(DashboardBlock, dashboard));
    expect(report).toContain('aria-label="Report summary"');
    expect(report).toContain("1,234.5");
  });
});
