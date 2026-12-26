import { useState } from "react";
import { applySchedulerChange, Button, Checkbox, CsvImport, ImageEditor, KanbanBoard, LocaleProvider, ReorderableList, Scheduler, type SchedulerEvent, type KanbanColumn, type LocaleMessages } from "@evenkit/ui";

const messages: LocaleMessages = {
  kanban: {
    summary: (items, columns, layout, locale) => `${new Intl.NumberFormat(locale).format(items)} ${layout === "list" ? "Einträge" : `Karten in ${new Intl.NumberFormat(locale).format(columns)} Spalten`}`,
    filter: "Karten suchen", filterPlaceholder: "Karten filtern…", clearFilter: "Filter löschen",
    help: "Am Griff ziehen, Alt + Pfeiltasten oder die Steuerelemente verwenden.", handleHint: "Ziehen oder Alt + Pfeiltasten verwenden",
    moveItem: title => `${title} verschieben`, moveUp: title => `${title} nach oben`, moveDown: title => `${title} nach unten`, up: "Nach oben", down: "Nach unten",
    moveColumn: (title, direction) => `${title} nach ${direction === "left" ? "links" : "rechts"}`, destination: title => `Spalte für ${title}`,
    saving: "Reihenfolge wird gespeichert…", saved: "Reihenfolge gespeichert.", cancelled: "Verschieben abgebrochen.",
    saveFailed: message => `${message ?? "Speichern fehlgeschlagen."} Die vorherige Reihenfolge wurde wiederhergestellt.`,
    emptyBoard: "Noch keine Karten.", emptyBoardHint: "Verschieben Sie eine Karte in diese Spalte.",
  },
  reorderableList: { column: "Einträge" },
  csvImport: {
    file: "CSV-Datei", preview: "Zeilen prüfen", importValid: "Gültige Zeilen importieren", retry: "Übrige Zeilen erneut importieren", download: "Fehlerbericht herunterladen",
    importing: "Zeilen werden importiert…", sourceLine: "Quellzeile", status: "Status", errors: "Fehler", extraSourceCells: "Zusätzliche Quellwerte",
    issue: issue => issue.code === "required" ? `${issue.field} fehlt.` : issue.code === "unclosed" ? `Nicht geschlossenes Anführungszeichen in Zeile ${issue.line}.` : "Prüfen Sie die CSV-Daten.",
    finished: (cancelled, imported, remaining) => `${cancelled ? "Import gestoppt." : "Import beendet."} ${imported} importiert; ${remaining} verbleiben.`,
    reportStatus: status => status === "invalid" ? "Ungültig" : status === "error" ? "Fehlgeschlagen" : status,
  },
  scheduler: {
    schedule: "Zeitplan", create: "Termin erstellen", edit: "Termin bearbeiten", title: "Termintitel", starts: "Beginn", ends: "Ende", save: "Termin speichern", close: "Editor schließen",
    issue: issue => issue.code === "endOrder" ? "Das Ende muss nach dem Beginn liegen." : issue.code === "missingTime" ? "Diese Uhrzeit existiert wegen der Zeitumstellung nicht." : "Prüfen Sie die Termindaten.",
    saved: "Termin gespeichert.", saveFailed: "Der Termin konnte nicht gespeichert werden.", eventCount: count => `${count} Termine`, emptyDay: "Keine Termine",
  },
  imageEditor: {
    title: () => "Bild bearbeiten", choose: "Bild wählen", replace: "Bild ersetzen", previewLabel: "Bildvorschau", zoom: "Vergrößerung", save: "Bild speichern", saveFailed: "Das Bild konnte nicht gespeichert werden.",
    issue: (issue, locale) => issue.code === "minimum" ? `Mindestens ${new Intl.NumberFormat(locale).format(issue.width)} × ${new Intl.NumberFormat(locale).format(issue.height)} Pixel erforderlich.` : "Prüfen Sie den Bildausschnitt.",
    ready: (width, height, locale) => `Bild bereit: ${new Intl.NumberFormat(locale).format(width)} × ${new Intl.NumberFormat(locale).format(height)} Pixel.`,
  },
};
const columns: readonly KanbanColumn[] = [
  { id: "queued", title: "Host queued", items: [{ id: "research", title: "Host research" }, { id: "sketch", title: "Host sketch" }] },
  { id: "review", title: "Host review", items: [] },
];

export function LocalizedWorkflowsPreview() {
  const [translated, setTranslated] = useState(true);
  const [fail, setFail] = useState(true);
  const [blankErrors, setBlankErrors] = useState(false);
  const [events, setEvents] = useState<SchedulerEvent[]>([]);
  async function wait(signal: AbortSignal) {
    await new Promise<void>((resolve, reject) => {
      const abort = () => { clearTimeout(timer); reject(new DOMException("Cancelled", "AbortError")); };
      const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, 900);
      if (signal.aborted) abort(); else signal.addEventListener("abort", abort, { once: true });
    });
  }
  async function save(signal: AbortSignal) { await wait(signal); if (fail) throw new Error("Host service unavailable."); }
  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized workflow examples">
    <header className="forms-preview-header"><h3>Ordering and rollback</h3><p>Move a card with Alt + an arrow key. Change language while the order is being saved.</p></header>
    <Button variant="outline" onClick={() => setTranslated(current => !current)}>{translated ? "Use English workflow labels" : "Use German workflow labels"}</Button>
    <Checkbox label="Reject workflow saves" checked={fail} onCheckedChange={value => setFail(value === true)} />
    <Checkbox label="Return blank service errors" checked={blankErrors} onCheckedChange={value => setBlankErrors(value === true)} />
    <LocaleProvider locale={translated ? "de-DE" : "en-US"} dir="rtl" messages={translated ? messages : {}}>
      <KanbanBoard title="Host work board" defaultColumns={columns} onSave={(_, { signal }) => save(signal)} />
      <ReorderableList title="Host ordered list" defaultItems={columns[0]!.items} onSave={(_, { signal }) => save(signal)} />
      <Scheduler events={events} initialDate="2026-11-19" today="2026-11-19" initialView="day" onChange={async (change, { signal }) => {
        await wait(signal); if (blankErrors) throw new Error("  "); if (!signal.aborted) setEvents(current => applySchedulerChange(current, change));
      }} />
      <CsvImport title="Host contact import" fields={[{ id: "name", label: "Host name", required: true }, { id: "email", label: "Host email", required: true }]}
        onImportRow={async (row, { signal }) => { await wait(signal); if (blankErrors) throw new Error("  "); return row.record.name === "Host blocked" ? { status: "error", message: "Host row rejected." } : { status: "success" }; }} />
      <ImageEditor constraints={{ minWidth: 32, minHeight: 32, maxWidth: 128, maxHeight: 128 }} onExport={async (_, { signal }) => { await wait(signal); if (blankErrors) throw new Error("  "); }} />
    </LocaleProvider>
  </section>;
}
