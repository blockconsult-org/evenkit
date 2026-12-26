import { useState } from "react";
import { Button, DonutChart, ExportAction, LineChart, LocaleProvider, ReportingControls, Sparkline, Statistic, type ExportState, type LocaleMessages } from "@evenkit/ui";

const messages: LocaleMessages = {
  charts: { chartLabel: title => `Diagramm ${title}`, tableLabel: title => `Daten: ${title}`, category: "Kategorie", missing: "Fehlt", showTable: "Daten anzeigen", legend: "Datenreihen" },
  chartExtensions: { total: "Summe", selectedShare: "Ausgewählter Anteil", categories: "Kategorien", latestMeasurement: "Letzter Messwert", missingMeasurements: count => `Messlücken: ${count}. Die Lücken bleiben offen.` },
  reporting: { label: "Berichtsoptionen", apply: "Bericht anwenden", reset: "Bericht zurücksetzen", updating: "Bericht wird aktualisiert…", unapplied: "Änderungen sind noch nicht angewendet." },
  exportAction: { label: "Bericht exportieren", preparingFile: "Datei wird vorbereitet…", ready: "Datei ist bereit.", cancel: "Export abbrechen", download: "Export herunterladen", prepareAnother: "Weiteren Export vorbereiten", progress: "Exportfortschritt" },
  statistic: { loadingStatus: label => `${label}: wird geladen`, missing: "Keine Daten" },
};
const data = [{ id: "first", label: "First period", values: { revenue: 1234.5 } }, { id: "second", label: "Second period", values: { revenue: null } }, { id: "third", label: "Third period", values: { revenue: 0 } }];
const series = { id: "revenue", label: "Revenue" };

export function LocalizedReportingPreview() {
  const [translated, setTranslated] = useState(true);
  const [period, setPeriod] = useState("week");
  const [pending, setPending] = useState(false);
  const [dirty, setDirty] = useState(true);
  const [exportState, setExportState] = useState<ExportState>({ status: "idle" });
  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized reporting examples">
    <h3>Reports and chart values</h3>
    <p className="forms-preview-note">The labels and number formats follow this scope. Report categories, summaries, and job results come from the application.</p>
    <div className="forms-preview-actions">
      <Button variant="outline" onClick={() => setTranslated(!translated)}>{translated ? "Use English reports" : "Use German reports"}</Button>
      <Button variant="outline" onClick={() => { setPending(false); setDirty(false); }}>Finish report update</Button>
      <Button variant="outline" onClick={() => setExportState({ status: "ready", href: "data:text/plain;charset=utf-8,Localized%20report", fileName: "localized-report.txt" })}>Finish sample export</Button>
    </div>
    <LocaleProvider locale={translated ? "de-DE" : "en-US"} dir="rtl" messages={translated ? messages : {}}>
      <Statistic label="Localized revenue" value={1234.5} unit="EUR" />
      <ReportingControls dir="ltr" period={{ label: "Report period", value: period, options: [{ value: "week", label: "Week" }, { value: "month", label: "Month" }], onValueChange: next => { setPeriod(next); setDirty(true); } }} dirty={dirty} pending={pending} onApply={() => setPending(true)} onReset={() => { setPeriod("week"); setPending(false); setDirty(false); }} />
      <ExportAction state={exportState} onPrepare={() => setExportState({ status: "progress", value: 25 })} onCancel={() => setExportState({ status: "idle" })} />
      <LineChart title="Umsatz" unit="EUR" data={data} series={[series]} />
      <DonutChart title="Revenue share" unit="EUR" summary="A measured value, one missing value, and a measured zero." data={data} series={series} />
      <Sparkline title="Revenue trend" unit="EUR" summary="The last measured value is zero." data={data} series={series} />
    </LocaleProvider>
  </section>;
}
