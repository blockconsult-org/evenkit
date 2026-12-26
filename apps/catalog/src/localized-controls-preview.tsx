import { useState } from "react";
import {
  Autocomplete, Button, Checkbox, CheckboxGroup, Combobox, CopyAction, DropdownMenuItem, Fieldset, FormActions, FormErrorSummary,
  LocaleProvider, Meter, OtpField, PasswordField, Progress, RadioGroup, SaveStatus, SearchField, SelectField,
  SliderField, SplitButton, TextField, type LocaleMessages,
} from "@evenkit/ui";

const germanMessages: LocaleMessages = {
  common: { required: "Erforderlich", optional: "Optional" },
  searchField: { clear: "Suche löschen" },
  passwordField: { showLabel: "Passwort anzeigen", hideLabel: "Passwort verbergen" },
  combobox: { open: "Auswahl öffnen", clear: "Auswahl löschen", empty: "Keine passende Auswahl.", loading: "Auswahl wird geladen…" },
  autocomplete: { open: "Vorschläge öffnen", clear: "Text löschen", empty: "Keine Vorschläge. Ihr Text bleibt erhalten." },
  select: { placeholder: "Bitte wählen", emptyMessage: "Keine Auswahl verfügbar." },
  form: { summaryHeading: "Bitte prüfen Sie diese Felder", dirtyMessage: "Ungespeicherte Änderungen" },
  saveStatus: { saving: "Änderungen werden gespeichert…" },
  copyAction: { copy: "Kopieren", copying: "Wird kopiert…", copied: "In die Zwischenablage kopiert.", error: "Kopieren fehlgeschlagen." },
  otpField: { invalidNumeric: length => `Geben Sie einen ${length}-stelligen Code ein.` },
  progress: { indeterminate: "In Bearbeitung", complete: locale => `${new Intl.NumberFormat(locale, { style: "percent" }).format(1)} abgeschlossen` },
  sliderField: {
    value: "Wert", lower: "Minimum", upper: "Maximum", empty: "Geben Sie einen Wert ein.", incomplete: "Vervollständigen Sie die Zahl.",
    invalidIssue: (issue, locale) => issue.code === "max" ? `Höchstens ${new Intl.NumberFormat(locale).format(issue.max)}.` : "Prüfen Sie die Zahl und ihre Schreibweise.",
  },
};

export function LocalizedControlsPreview() {
  const [german, setGerman] = useState(true);
  const [preventReset, setPreventReset] = useState(true);
  const [groupDirection, setGroupDirection] = useState<"ltr" | "rtl">("rtl");
  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized form examples">
    <header className="forms-preview-header"><h3>Forms and native validation</h3><p>The German dictionary changes interface copy. Field names and option text are supplied by this example.</p></header>
    <Button variant="outline" onClick={() => setGerman(current => !current)}>{german ? "Use English form labels" : "Use German form labels"}</Button>
    <LocaleProvider locale={german ? "de-DE" : "en-US"} dir="rtl" messages={german ? germanMessages : {}}>
      <div className="forms-preview-stack" dir="rtl" lang={german ? "de" : "en"}>
        <SearchField label="Document query" defaultValue="Project" required />
        <PasswordField label="Workspace password" defaultValue="sample" />
        <Combobox label="RTL choice" options={[]} />
        <Combobox label="Local LTR choice" dir="ltr" openLabel="Open this choice" options={[]} />
        <Autocomplete label="Free topic" options={[]} />
        <SelectField label="Empty choice" options={[]} />
        <RadioGroup label="RTL keyboard choice" orientation="horizontal" defaultValue="a" options={[{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }]} />
        <RadioGroup label="LTR keyboard choice" orientation="horizontal" dir="ltr" defaultValue="a" options={[{ value: "a", label: "First" }, { value: "b", label: "Second" }]} />
        <SliderField label="Localized amount" defaultValue={1.25} min={0} max={5} step={0.25} />
        <SliderField label="Local amount" defaultValue={1.25} min={0} max={5} step={0.25} dir="ltr" locale="en-US" labels={{ value: "Local value", invalid: () => "Local numeric error" }} />
        <SliderField label="Blank diagnostic amount" name="blankDiagnostic" defaultValue={1.25} min={0} max={5} step={0.25}
          labels={{ invalidIssue: () => "", empty: "", incomplete: "" }} />
        <form aria-label="Localized code form" onSubmit={event => event.preventDefault()}>
          <OtpField id="localized-access-code" label="Access code" name="code" length={4} required />
          <Button type="submit" variant="outline">Check access code</Button>
        </form>
        <form aria-label="Cancelled native choice reset" className="forms-preview-stack" onSubmit={event => event.preventDefault()}
          onReset={event => { if (preventReset) event.preventDefault(); }}>
          <Checkbox label="Required consent" name="consent" required />
          <div className="forms-preview-actions"><Button type="submit" variant="outline">Check consent</Button><Button type="reset" variant="outline">Reset consent</Button></div>
          <Button variant="ghost" onClick={() => setPreventReset(current => !current)}>{preventReset ? "Allow consent reset" : "Prevent consent reset"}</Button>
        </form>
        <div className="forms-preview-actions">
          <CopyAction text="Project reference" writeText={() => new Promise(resolve => setTimeout(resolve, 900))} />
          <SplitButton menuLabel="Other project actions" menu={<DropdownMenuItem>Review project</DropdownMenuItem>}>Save project</SplitButton>
        </div>
        <Progress label="Preparing project" />
        <Meter label="Document limit" value={1234} max={2000} />
        <FormErrorSummary errors={[{ fieldId: "localized-access-code", message: "Enter the access code supplied for this project." }]} />
        <FormActions dirty /><SaveStatus state="saving" />
      </div>
    </LocaleProvider>
    <section className="forms-preview-stack" aria-label="Direction inheritance examples">
      <h3>Native and scoped direction</h3>
      <div dir="rtl" className="forms-preview-stack">
        <TextField label="Native inherited name" defaultValue="Original" />
        <Checkbox label="Native inherited choice" />
      </div>
      <LocaleProvider dir="ltr">
        <Button variant="outline" onClick={() => setGroupDirection(current => current === "rtl" ? "ltr" : "rtl")}>Change group direction</Button>
        <Fieldset legend="Scoped direction group" dir={groupDirection}>
          <TextField label="Scoped inherited name" defaultValue="Original" />
          <Checkbox label="Scoped inherited choice" />
        </Fieldset>
        <CheckboxGroup label="Explicit RTL choices" dir="rtl"><Checkbox label="Nested RTL choice" /></CheckboxGroup>
        <Fieldset legend="مجموعة تلقائية" dir="auto"><TextField label="تسمية تلقائية" defaultValue="مرحبا" /></Fieldset>
      </LocaleProvider>
    </section>
  </section>;
}
