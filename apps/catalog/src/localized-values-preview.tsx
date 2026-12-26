import { useState } from "react";
import { Button, Calendar, DatePicker, DateRangePicker, FormattedDate, LocaleProvider, MultiSelect, NumberField, TimeField, TokenInput, formatDateOnly, formatNumber, type LocaleMessages } from "@evenkit/ui";

const german: LocaleMessages = {
  numberField: { increase: "Erhöhen", decrease: "Verringern", incomplete: "Zahl vervollständigen.", invalidIssue: (issue, locale) => issue.code === "step" ? `Schritte von ${formatNumber(issue.step, { locale })} ab ${formatNumber(issue.origin, { locale })} verwenden.` : "Gültige Zahl eingeben." },
  multiValue: { selectedValues: "Ausgewählte Werte", openOptions: "Optionen öffnen", remove: value => `${value} entfernen`, duplicate: token => `${token} ist bereits vorhanden.`, limit: maximum => `Höchstens ${maximum} Werte hinzufügen.`, pendingDraft: "Wert mit Enter hinzufügen oder entfernen.", addedCount: (count, maximum) => maximum === undefined ? `${count} hinzugefügt` : `${count} von ${maximum} hinzugefügt` },
  calendar: { label: "Kalender", previousMonth: "Vorheriger Monat", nextMonth: "Nächster Monat", today: "Heute", keyboardHelp: "Pfeiltasten zum Blättern. Bild auf/ab für Monate." },
  dateControls: {
    calendar: "Datum wählen", rangeCalendar: "Zeitraum wählen", start: "Beginn", end: "Ende", rangePrompt: "Ersten und letzten Tag wählen.",
    dateIssue: issue => issue.code === "rangeUnavailable" ? "Der Zeitraum enthält ein gesperrtes Datum." : "Gültiges Datum eingeben.",
    timeIssue: issue => issue.code === "step" ? `Abstände von ${issue.minuteStep} Minuten verwenden.` : "Gültige Uhrzeit eingeben.",
    rangeEndPrompt: (start, locale) => `Enddatum nach ${formatDateOnly(start, { locale })} wählen.`,
  },
};

export function LocalizedValuesPreview() {
  const [translated, setTranslated] = useState(true);
  const [readOnly, setReadOnly] = useState(false);
  const [submitted, setSubmitted] = useState("");
  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized values examples">
    <h3>Dates, numbers, and selections</h3>
    <p className="forms-preview-note">Switch language while editing to see formatting and validation update. Date and time form values keep their canonical format.</p>
    <div className="forms-preview-actions">
      <Button variant="outline" onClick={() => setTranslated(!translated)}>{translated ? "Use English values" : "Use German values"}</Button>
      <Button variant="outline" onClick={() => setReadOnly(!readOnly)}>{readOnly ? "Edit numeric value" : "Make numeric value read only"}</Button>
    </div>
    <LocaleProvider locale={translated ? "de-DE" : "en-US"} dir="rtl" messages={translated ? german : {}}>
      <form className="forms-preview-stack" aria-label="Localized number form" onSubmit={event => { event.preventDefault(); const data = new FormData(event.currentTarget); setSubmitted(`Quantity ${data.get("quantity")}; tags ${data.getAll("tags").join(", ")}`); }} onReset={() => setSubmitted("")}>
        <NumberField label="Localized quantity" name="quantity" defaultValue={1234.5} min={0} step={0.5} readOnly={readOnly} />
        <TokenInput label="Localized tags" name="tags" defaultValue={["Alpha"]} maxTokens={2} validateToken={token => token === "Blocked" ? "Host rejects this value." : undefined} />
        <div className="forms-preview-actions"><Button type="submit">Submit localized values</Button><Button type="reset" variant="outline">Reset localized values</Button></div>
        <p role="status" aria-label="Submitted localized values">{submitted}</p>
      </form>
      <MultiSelect label="Localized teams" defaultValue={["studio"]} options={[{ value: "studio", label: "Studio" }, { value: "support", label: "Support" }]} />
      <DatePicker label="Localized date" name="localized-date" defaultValue="2026-11-19" today="2026-11-19" />
      <TimeField label="Localized time" name="localized-time" defaultValue="09:30" minuteStep={15} />
      <DateRangePicker label="Localized range" defaultValue={{ start: "2026-11-19", end: null }} today="2026-11-19" isDateUnavailable={date => date === "2026-11-20"} />
      <Calendar label="Explicit LTR calendar" dir="ltr" value="2026-11-19" today="2026-11-19" />
      <p><FormattedDate value="2026-11-19" /></p>
    </LocaleProvider>
    <section aria-label="Native RTL values" dir="rtl"><Calendar label="Native RTL calendar" today="2026-11-19" /></section>
  </section>;
}
