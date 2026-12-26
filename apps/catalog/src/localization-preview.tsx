import { useRef, useState } from "react";
import {
  Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
  InlineEdit, LocaleProvider, RepeatableFieldGroup, TextField, defaultCommonLabels,
  useComponentLabels, useLocale, useLocaleFormatters,
  type InlineEditSnapshot, type KitDirection, type LocaleMessages,
} from "@evenkit/ui";
import "./forms-preview.css";
import { LocalizedFeedbackPreview } from "./localized-feedback-preview.js";
import { LocalizedControlsPreview } from "./localized-controls-preview.js";
import { LocalizedMediaPreview } from "./localized-media-preview.js";
import { LocalizedValuesPreview } from "./localized-values-preview.js";
import { LocalizedChatPreview } from "./localized-chat-preview.js";
import { LocalizedCompositionsPreview } from "./localized-compositions-preview.js";
import { LocalizedReportingPreview } from "./localized-reporting-preview.js";
import { LocalizedWorkflowsPreview } from "./localized-workflows-preview.js";
import { LocalizedThemeBuilderPreview } from "./localized-theme-builder-preview.js";
import { LocalizedHelpPreview } from "./localized-help-preview.js";
import { LocalizedAiSecurityPreview } from "./localized-ai-security-preview.js";
import { LocalizedWebsitePreview } from "./localized-website-preview.js";
import { LocalizedShellPreview } from "./localized-shell-preview.js";
import { LocalizedDocumentsPreview } from "./localized-documents-preview.js";
import { LocalizedWebsiteFormsPreview } from "./localized-website-forms-preview.js";
import { LocalizedBlocksPreview } from "./localized-blocks-preview.js";
import { LocalizedRegistryBlocksPreview } from "./localized-registry-blocks-preview.js";
import { LocalizedRecordsPreview } from "./localized-records-preview.js";

type Language = "en" | "de" | "ar";
const messages: Record<Language, LocaleMessages> = {
  en: {},
  de: {
    common: { required: "Erforderlich", optional: "Optional" },
    inlineEdit: {
      edit: "Bearbeiten", editLabel: label => `${label} bearbeiten`, save: "Speichern", cancel: "Abbrechen",
      reload: "Aktuellen Wert verwenden", empty: "Nicht festgelegt", saving: "Änderungen werden gespeichert…",
      saved: "Änderungen gespeichert.", cancelled: "Änderungen verworfen.", failed: "Speichern fehlgeschlagen. Bitte erneut versuchen.",
      conflict: "Dieser Wert wurde inzwischen geändert. Ihr Entwurf bleibt erhalten. Laden Sie den aktuellen Wert vor dem Speichern.",
    },
    repeatableFieldGroup: {
      add: "Kontakt hinzufügen", remove: label => `${label} entfernen`, row: index => `Kontakt ${index + 1}`,
      empty: "Keine Kontakte vorhanden.", pending: "Kontakte werden aktualisiert…", added: label => `${label} hinzugefügt.`,
      removed: label => `${label} entfernt.`, failed: "Die Kontakte konnten nicht aktualisiert werden.",
      cancel: "Aktualisierung abbrechen", cancelled: "Aktualisierung abgebrochen.", limit: maximum => `Alle ${maximum} Plätze sind belegt.`,
    },
  },
  ar: {
    common: { required: "مطلوب", optional: "اختياري" },
    inlineEdit: {
      edit: "تعديل", editLabel: label => `تعديل ${label}`, save: "حفظ", cancel: "إلغاء", reload: "استخدام أحدث قيمة",
      empty: "غير محدد", saving: "جارٍ حفظ التغييرات…", saved: "تم حفظ التغييرات.", cancelled: "تم إلغاء التغييرات.",
      failed: "تعذر الحفظ. حاول مرة أخرى.", conflict: "تغيرت هذه القيمة أثناء التعديل. مسودتك محفوظة. استخدم أحدث قيمة قبل الحفظ.",
    },
    repeatableFieldGroup: {
      add: "إضافة جهة اتصال", remove: label => `إزالة ${label}`, row: index => `جهة الاتصال ${index + 1}`,
      empty: "لا توجد جهات اتصال.", pending: "جارٍ تحديث جهات الاتصال…", added: label => `تمت إضافة ${label}.`,
      removed: label => `تمت إزالة ${label}.`, failed: "تعذر تحديث جهات الاتصال.",
      cancel: "إلغاء التحديث", cancelled: "تم إلغاء التحديث.", limit: maximum => `الحد الأقصى لجهات الاتصال: ${maximum}.`,
    },
  },
};
const copy = {
  en: { project: "Project name", save: "Save project name", contacts: "Project contacts", name: "Name", open: "Open project details", close: "Close details", details: "Project details", description: "Edit the saved name in this dialog.", nested: "Recommended", local: "Needed for delivery" },
  de: { project: "Projektname", save: "Vollständigen Projektnamen speichern", contacts: "Projektkontakte", name: "Name", open: "Projektdetails öffnen", close: "Details schließen", details: "Projektdetails", description: "Bearbeiten Sie den gespeicherten Namen in diesem Dialog.", nested: "Empfohlen", local: "Für die Zustellung benötigt" },
  ar: { project: "اسم المشروع", save: "حفظ اسم المشروع", contacts: "جهات اتصال المشروع", name: "الاسم", open: "فتح تفاصيل المشروع", close: "إغلاق التفاصيل", details: "تفاصيل المشروع", description: "عدّل الاسم المحفوظ في هذه النافذة.", nested: "موصى به", local: "مطلوب للتسليم" },
};

function wait(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const abort = () => { clearTimeout(timer); reject(new DOMException("Cancelled", "AbortError")); };
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, 900);
    if (signal.aborted) abort(); else signal.addEventListener("abort", abort, { once: true });
  });
}

function CommonCopy({ required }: { required: string }) {
  const labels = useComponentLabels("common", defaultCommonLabels, { required });
  return <output data-testid="nested-labels">{labels.required} · {labels.optional}</output>;
}

function LocalizedWorkspace({ language }: { language: Language }) {
  const { locale, dir } = useLocale();
  const format = useLocaleFormatters();
  const words = copy[language];
  const nextId = useRef(2);
  const [project, setProject] = useState<InlineEditSnapshot>({ value: "Workshop", revision: 1 });
  const [contacts, setContacts] = useState<readonly { id: string; name: string }[]>([{ id: "one", name: "Alex Morgan" }]);
  const editor = {
    ...project, contextKey: "localized-project", label: words.project, onCommit: setProject,
    onSave: async (value: string, context: { signal: AbortSignal; revision: string | number }) => {
      await wait(context.signal);
      return { status: "saved" as const, value, revision: Number(context.revision) + 1 };
    },
  };
  return <section className="forms-preview-stack" lang={locale} dir={dir} data-testid="localized-workspace" aria-label="Localized workspace example">
    <InlineEdit {...editor} labels={{ save: words.save }} />
    <RepeatableFieldGroup contextKey="localized-contacts" legend={words.contacts} items={contacts} getItemId={item => item.id}
      createItem={() => ({ id: `contact-${nextId.current++}`, name: "" })} minItems={1} maxItems={3}
      onItemsChange={async (next, { signal }) => { await wait(signal); if (!signal.aborted) setContacts(next); }}
      renderRow={({ item, idPrefix, disabled }) => <TextField id={`${idPrefix}-name`} label={words.name} value={item.name} disabled={disabled}
        onChange={event => setContacts(current => current.map(contact => contact.id === item.id ? { ...contact, name: event.target.value } : contact))} />} />
    <output data-testid="localized-number" className="forms-preview-note">{format.formatNumber(1234.5)}</output>
    <LocaleProvider messages={{ common: { optional: words.nested } }}><CommonCopy required={words.local} /></LocaleProvider>
    <Dialog><DialogTrigger asChild><Button variant="outline">{words.open}</Button></DialogTrigger>
      <DialogContent dir={dir} lang={locale} closeLabel={words.close}>
        <DialogHeader><DialogTitle>{words.details}</DialogTitle><DialogDescription>{words.description}</DialogDescription></DialogHeader>
        <InlineEdit {...editor} />
      </DialogContent>
    </Dialog>
  </section>;
}

export function LocalizationPreview() {
  const [language, setLanguage] = useState<Language>("en");
  const locale = language === "de" ? "de-DE" : language === "ar" ? "ar" : "en-US";
  const dir: KitDirection = language === "ar" ? "rtl" : "ltr";
  return <div className="forms-preview forms-preview-stack">
    <div className="forms-preview-actions" role="group" aria-label="Example language">
      {(["en", "de", "ar"] as const).map(value => <Button key={value} variant="outline" aria-pressed={language === value} onClick={() => setLanguage(value)}>
        {value === "en" ? "English" : value === "de" ? "Deutsch" : "العربية"}
      </Button>)}
    </div>
    <p className="forms-preview-note">Switch languages during a save or while adding a contact. The draft and pending action remain in place. These dictionaries illustrate application translations.</p>
    <LocaleProvider locale={locale} dir={dir} messages={messages[language]}><LocalizedWorkspace language={language} /></LocaleProvider>
    <LocalizedFeedbackPreview />
    <LocalizedControlsPreview />
    <LocalizedMediaPreview />
    <LocalizedValuesPreview />
    <LocalizedChatPreview />
    <LocalizedCompositionsPreview />
    <LocalizedReportingPreview />
    <LocalizedWorkflowsPreview />
    <LocalizedThemeBuilderPreview />
    <LocalizedHelpPreview />
    <LocalizedAiSecurityPreview />
    <LocalizedWebsitePreview />
    <LocalizedShellPreview />
    <LocalizedDocumentsPreview />
    <LocalizedWebsiteFormsPreview />
    <LocalizedBlocksPreview />
    <LocalizedRegistryBlocksPreview />
    <LocalizedRecordsPreview />
  </div>;
}
