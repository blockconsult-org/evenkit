import { useRef, useState } from "react";
import { Button, Checkbox, LocaleProvider, type LocaleMessages } from "@evenkit/ui";
import { DashboardBlock } from "../../../registry/blocks/dashboard.js";
import { RecordDetail } from "../../../registry/blocks/record-detail.js";
import { RecordWorkflow, type WorkflowDraft, type WorkflowRecord } from "../../../registry/blocks/record-workflow.js";

const messages: LocaleMessages = {
  dashboardBlock: { summary: "Berichtszusammenfassung", activity: "Berichtsaktivität" },
  recordDetail: { back: "Zurück zu Projekten", edit: "Projekt bearbeiten", overview: "Übersicht", activity: "Aktivität", sections: "Projektbereiche", saved: name => `${name} gespeichert.` },
  recordWorkflow: {
    title: "Projekte", description: "Projekte prüfen und bearbeiten.", create: "Projekt erstellen", editTitle: "Projekt bearbeiten", name: "Projektname", requiredName: "Geben Sie einen Projektnamen ein.",
    status: "Status", draft: "Entwurf", active: "Aktiv", details: "Projektdetails", notes: "Notizen", projectNotes: "Projektnotizen", save: "Projekt speichern", retry: "Erneut speichern", cancel: "Abbrechen", cancelSave: "Speichern abbrechen",
    saving: "Projekt wird gespeichert…", cancelled: "Speichern abgebrochen. Ihr Entwurf bleibt erhalten.", dirty: "Ungespeicherte Änderungen", clean: "Keine ungespeicherten Änderungen", notSaved: "Projekt nicht gespeichert",
    saveFailed: message => `${message ?? "Das Projekt konnte nicht gespeichert werden."} Ihr Entwurf bleibt für einen neuen Versuch erhalten.`, saved: name => `${name} gespeichert.`,
    appliedStatus: status => `Status: ${status === "active" ? "Aktiv" : "Entwurf"}`,
  },
};

export function LocalizedRecordsPreview() {
  const [translated, setTranslated] = useState(true);
  const [fail, setFail] = useState(true);
  const [blank, setBlank] = useState(false);
  const [showDetails, setShowDetails] = useState(true);
  const [period, setPeriod] = useState("month");
  const [records, setRecords] = useState<readonly WorkflowRecord[]>([{ id: "host", name: "Host project", notes: "Host note", status: "draft" }]);
  const nextId = useRef(1);
  async function save(draft: WorkflowDraft, { signal }: { signal: AbortSignal }) {
    await new Promise<void>((resolve, reject) => {
      const abort = () => { clearTimeout(timer); reject(new DOMException("Cancelled", "AbortError")); };
      const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, 900);
      if (signal.aborted) abort(); else signal.addEventListener("abort", abort, { once: true });
    });
    if (fail) throw new Error(blank ? "  " : "Host save rejected.");
    const saved = { ...draft, id: draft.id ?? `record-${nextId.current++}` };
    setRecords(current => current.some(record => record.id === saved.id) ? current.map(record => record.id === saved.id ? saved : record) : [...current, saved]);
    return saved;
  }
  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized record examples">
    <header className="forms-preview-header"><h3>Reusable record blocks</h3><p>Interface labels follow the locale. Record names, notes, metadata and service messages stay with the host.</p></header>
    <Button variant="outline" onClick={() => setTranslated(current => !current)}>{translated ? "Use English record labels" : "Use German record labels"}</Button>
    <Checkbox label="Reject record saves" checked={fail} onCheckedChange={value => setFail(value === true)} />
    <Checkbox label="Return blank record errors" checked={blank} onCheckedChange={value => setBlank(value === true)} />
    {!showDetails && <Button variant="outline" onClick={() => setShowDetails(true)}>Show record details</Button>}
    <LocaleProvider locale={translated ? "de-DE" : "en-US"} dir="rtl" messages={translated ? messages : {}}>
      <DashboardBlock title="Host report" dir="ltr" statistics={[{ id: "amount", label: "Host amount", value: 1234.5 }]}
        controls={{ period: { label: "Host period", value: period, onValueChange: setPeriod, options: [{ value: "month", label: "Host month" }, { value: "week", label: "Host week" }] } }} />
      <RecordWorkflow title="Host record list" records={records} onSave={save} />
      {showDetails && <RecordDetail record={records[0]!} metadata={[{ id: "owner", label: "Host owner", value: "Host person" }]} timeZone="UTC"
        activity={[{ id: "host-history", label: "Host history", events: [{ id: "event", actor: "Host person", action: "Host action", timestamp: "2026-11-19T09:00:00Z" }] }]}
        onBack={() => setShowDetails(false)} onSave={save} />}
    </LocaleProvider>
  </section>;
}
