import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Label } from "./field-frame.js";
import { TextField } from "./field.js";
import { Autocomplete, Combobox, Fieldset, FormActions, FormErrorSummary, PasswordField, SaveStatus, SearchField } from "./form-controls.js";
import { LocaleProvider, type LocaleMessages } from "./localization.js";
import { SelectField } from "./select.js";
import { CopyAction, Meter, Progress } from "./selection-controls.js";
import { OtpField } from "./otp-field.js";

const messages: LocaleMessages = {
  common: { required: "Pflicht", optional: "Freiwillig" },
  form: { summaryHeading: "Felder prüfen", dirtyMessage: "Nicht gespeichert" },
  searchField: { clear: "Suche löschen" },
  passwordField: { show: "Anzeigen", hide: "Verbergen", showLabel: "Passwort anzeigen", hideLabel: "Passwort verbergen" },
  combobox: { open: "Auswahl öffnen", clear: "Auswahl löschen" },
  autocomplete: { open: "Vorschläge öffnen", clear: "Text löschen" },
  select: { placeholder: "Bitte wählen" },
  saveStatus: { saving: "Wird gespeichert" },
};

describe("localized field controls", () => {
  it("translates built-in field copy and keeps host text and explicit props", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages }, createElement(Fragment, null,
      createElement(TextField, { label: "Host name", required: true, dir: "ltr", hint: "Host hint" }),
      createElement(Label, { required: true, labels: { required: "Local cue" } }, "Local label"),
      createElement(Fieldset, { legend: "Host legend", optional: true }),
      createElement(SearchField, { label: "Search", defaultValue: "query" }),
      createElement(SearchField, { label: "Second search", defaultValue: "query", clearLabel: "Local clear" }),
      createElement(PasswordField, { label: "Password" }),
      createElement(PasswordField, { label: "Other password", showText: "", showLabel: "Local reveal" }),
      createElement(FormErrorSummary, { errors: [{ fieldId: "name", message: "Host error" }] }),
      createElement(FormActions, { dirty: true }),
      createElement(SaveStatus, { state: "saving" }),
      createElement(SaveStatus, { state: "saved" }, "Host notice"),
    )));
    for (const text of ["Pflicht", "Freiwillig", "Local cue", "Host hint", "Host error", "Felder prüfen", "Nicht gespeichert", "Wird gespeichert", "Host notice"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="Suche löschen"');
    expect(html).toContain('aria-label="Local clear"');
    expect(html).toContain('aria-label="Passwort anzeigen"');
    expect(html).toContain('aria-label="Anzeigen Local reveal"');
    expect(html).toMatch(/class="pk-field" dir="ltr"/);
  });

  it("translates choice names and preserves existing per-instance names", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { messages, dir: "rtl" }, createElement(Fragment, null,
      createElement(Combobox, { label: "Team", options: [{ value: "id", label: "Host option" }], defaultValue: "id" }),
      createElement(Autocomplete, { label: "Topic", options: [], openLabel: "Local suggestions" }),
      createElement(SelectField, { label: "Choice", options: [], placeholder: "Local choice", dir: "ltr" }),
    )));
    expect(html).toContain('aria-label="Auswahl öffnen"');
    expect(html).toContain('aria-label="Local suggestions"');
    expect(html).toContain("Local choice");
    expect(html).toContain('dir="ltr"');
    expect(html).toContain('dir="rtl"');
  });

  it("scopes copy and measurement defaults while keeping code entry left-to-right", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: {
      copyAction: { copy: "Kopieren" }, progress: { indeterminate: "In Bearbeitung", complete: () => "Abgeschlossen" },
    } }, createElement(Fragment, null,
      createElement(CopyAction, { text: "record" }),
      createElement(CopyAction, { text: "record", shape: "icon", "aria-label": "Local copy" }),
      createElement(Progress, { label: "Pending" }),
      createElement(Progress, { label: "Done", value: 100 }),
      createElement(Progress, { label: "Local", valueText: "Host progress" }),
      createElement(Meter, { label: "Amount", value: 1234, max: 2000 }),
      createElement(OtpField, { label: "Code", defaultValue: "0012", length: 4 }),
    )));
    for (const text of ["Kopieren", "In Bearbeitung", "Abgeschlossen", "Host progress", "1.234 / 2.000"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="Local copy"');
    expect(html).toMatch(/class="pk-otp-field" dir="rtl"/);
    expect(html).toMatch(/dir="ltr"[^>]*value="0012"/);
  });
});
