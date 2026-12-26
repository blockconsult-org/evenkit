import { useCallback, useRef, useState } from "react";
import { Button, Checkbox, LocaleProvider, type DocumentEntry, type DocumentLibraryLoad, type LocaleMessages } from "@evenkit/ui";
import { ProfileSettings, type ProfileValue } from "../../../registry/blocks/account-settings.js";
import { AvatarUpload, type AvatarValue } from "../../../registry/blocks/avatar-upload.js";
import { DocumentLibraryBlock } from "../../../registry/blocks/document-library.js";

type Language = "de" | "ar";
const messages: Record<Language, LocaleMessages> = {
  de: {
    profileSettingsBlock: { label: "Profil bearbeiten", heading: "Profil", description: "Name und E-Mail aktualisieren.", name: "Vollständiger Name", email: "E-Mail", saving: "Profil wird gespeichert…", saved: "Profil gespeichert.", failed: "Das Profil konnte nicht gespeichert werden.", retry: "Erneut speichern", save: "Profil speichern", cancel: "Speichern abbrechen", clean: "Keine Änderungen", dirty: "Nicht gespeichert", reset: "Zurücksetzen", cancelled: "Speichern abgebrochen. Der Entwurf bleibt erhalten." },
    avatarUploadBlock: { label: name => `Bild für ${name}`, heading: () => "Profilbild", description: "Bild auswählen und speichern.", choose: () => "Bild wählen", replace: () => "Bild ersetzen", selected: "Ausgewähltes Bild", ready: "Bereit zum Speichern", save: () => "Bild speichern", saving: () => "Bild wird gespeichert…", saved: () => "Bild gespeichert.", removed: () => "Bild entfernt.", remove: () => "Bild entfernen", undo: "Entfernen rückgängig", reset: "Zurücksetzen", cancel: "Speichern abbrechen", retry: "Erneut speichern", clean: "Keine Änderungen", dirty: "Nicht gespeichert", unsavedRemoval: "Entfernen noch nicht gespeichert.", caption: (_kind, state) => state === "removed" ? "Entfernen vorgemerkt" : state === "selected" ? "Ausgewähltes Bild" : "Gespeichertes Bild" },
    documentLibraryBlock: { refresh: "Dokumente aktualisieren", removeTitle: "Auswahl entfernen?", removeDescription: (_count, count) => `${count} Einträge werden entfernt. Die letzte Entfernung kann rückgängig gemacht werden.`, removing: "Einträge werden entfernt…", remove: "Einträge entfernen", cancelRemove: "Entfernen abbrechen", retryRemove: "Entfernen wiederholen", keepSelection: "Abbrechen behält die Auswahl.", removed: (count, formatted) => `${formatted} ${count === 1 ? "Eintrag" : "Einträge"} entfernt.`, recoverable: (count, formatted) => `${formatted} ${count === 1 ? "Eintrag kann" : "Einträge können"} wiederhergestellt werden.`, undo: "Entfernen rückgängig", restoring: "Einträge werden wiederhergestellt…", restored: "Einträge wiederhergestellt.", cancelRestore: "Wiederherstellen abbrechen", removeFailed: "Entfernen fehlgeschlagen. Erneut versuchen oder abbrechen." },
    documentLibrary: { remove: "Auswahl entfernen", library: "Dokumente" }, dataTable: { selectRow: name => `Auswählen ${name}` }, dialog: { close: "Dialog schließen" },
  },
  ar: {
    profileSettingsBlock: { label: "تعديل الملف", heading: "الملف الشخصي", description: "تحديث الاسم والبريد.", name: "الاسم الكامل", email: "البريد الإلكتروني", saving: "جارٍ حفظ الملف…", saved: "تم حفظ الملف.", failed: "تعذر حفظ الملف.", retry: "إعادة الحفظ", save: "حفظ الملف", cancel: "إلغاء الحفظ", clean: "لا تغييرات", dirty: "غير محفوظ", reset: "إعادة الضبط", cancelled: "تم إلغاء الحفظ. المسودة محفوظة." },
    avatarUploadBlock: { label: name => `صورة ${name}`, heading: () => "صورة الملف", description: "اختر صورة واحفظها.", choose: () => "اختيار صورة", replace: () => "استبدال الصورة", selected: "الصورة المحددة", ready: "جاهزة للحفظ", save: () => "حفظ الصورة", saving: () => "جارٍ حفظ الصورة…", saved: () => "تم حفظ الصورة.", removed: () => "تمت إزالة الصورة.", remove: () => "إزالة الصورة", undo: "التراجع عن الإزالة", reset: "إعادة الضبط", cancel: "إلغاء الحفظ", retry: "إعادة الحفظ", clean: "لا تغييرات", dirty: "غير محفوظ", unsavedRemoval: "الإزالة غير محفوظة.", caption: (_kind, state) => state === "removed" ? "الإزالة معلقة" : state === "selected" ? "الصورة المحددة" : "الصورة المحفوظة" },
    documentLibraryBlock: { refresh: "تحديث المستندات", removeTitle: "إزالة العناصر المحددة؟", removeDescription: (_count, count) => `ستتم إزالة ${count} عنصر. يمكنك التراجع عن الإزالة الأخيرة.`, removing: "جارٍ إزالة العناصر…", remove: "إزالة العناصر", cancelRemove: "إلغاء الإزالة", retryRemove: "إعادة الإزالة", keepSelection: "الإلغاء يحتفظ بالتحديد.", removed: (_count, count) => `تمت إزالة ${count} عنصر.`, recoverable: (_count, count) => `يمكن استعادة ${count} عنصر.`, undo: "التراجع عن الإزالة", restoring: "جارٍ استعادة العناصر…", restored: "تمت استعادة العناصر.", cancelRestore: "إلغاء الاستعادة", removeFailed: "تعذرت الإزالة. أعد المحاولة أو ألغِ الإجراء." },
    documentLibrary: { remove: "إزالة المحدد", library: "المستندات" }, dataTable: { selectRow: name => `اختيار ${name}` }, dialog: { close: "إغلاق النافذة" },
  },
};
const initialDocuments: readonly DocumentEntry[] = [{ id: "notes", kind: "file", name: "Host notes.txt", mimeType: "text/plain", sizeBytes: 20, preview: { status: "ready", text: "Host document content" } }];

function wait(signal: AbortSignal, onAbort: () => void) {
  return new Promise<void>((resolve, reject) => {
    const abort = () => { clearTimeout(timer); onAbort(); reject(new DOMException("Cancelled", "AbortError")); };
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, 900);
    if (signal.aborted) abort(); else signal.addEventListener("abort", abort, { once: true });
  });
}

export function LocalizedBlocksPreview() {
  const [language, setLanguage] = useState<Language>("de");
  const [switchDuringRemoval, setSwitchDuringRemoval] = useState(false);
  const [profile, setProfile] = useState<ProfileValue>({ id: "host", name: "Host person", email: "host@example.com" });
  const [avatar, setAvatar] = useState<AvatarValue | null>(null);
  const [cancelled, setCancelled] = useState(0);
  const profileAttempts = useRef(0);
  const documents = useRef(initialDocuments);
  const load = useCallback<DocumentLibraryLoad>(async query => {
    const data = documents.current.filter(item => item.name.toLowerCase().includes(query.search.toLowerCase()));
    return { data, total: data.length };
  }, []);
  const onAbort = () => setCancelled(count => count + 1);
  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized registry examples">
    <h3>Reusable blocks across languages</h3>
    <p className="forms-preview-note">Change languages while saving a profile or image. The profile's first request fails; document removal can switch to Arabic while its confirmation is open.</p>
    <div className="forms-preview-actions" role="group" aria-label="Registry example language">
      <Button variant="outline" aria-pressed={language === "de"} onClick={() => setLanguage("de")}>Deutsch</Button>
      <Button variant="outline" aria-pressed={language === "ar"} onClick={() => setLanguage("ar")}>العربية</Button>
    </div>
    <Checkbox label="Switch to Arabic during document removal" checked={switchDuringRemoval} onCheckedChange={value => setSwitchDuringRemoval(value === true)} />
    <LocaleProvider locale={language === "de" ? "de-DE" : "ar-EG"} dir={language === "ar" ? "rtl" : "ltr"} messages={messages[language]}>
      <section aria-label="Localized profile block"><ProfileSettings profile={profile} onSaved={setProfile} onSave={async (draft, { signal }) => {
        const attempt = ++profileAttempts.current;
        await wait(signal, onAbort);
        if (attempt === 1) throw new Error(" ");
        return draft;
      }} /></section>
      <section aria-label="Localized avatar block"><AvatarUpload ownerId="host" name="Host person" value={avatar} onSaved={setAvatar} onSave={async (change, { signal }) => {
        await wait(signal, onAbort);
        return change.kind === "remove" ? null : { id: `asset:${change.file.name}`, name: change.file.name, mimeType: "image/png", previewState: "unavailable" };
      }} /></section>
      <section aria-label="Localized document block"><DocumentLibraryBlock scopeKey="host" load={load}
        onRemove={async (ids, { signal }) => {
          const languageTimer = switchDuringRemoval ? setTimeout(() => setLanguage("ar"), 200) : undefined;
          try { await wait(signal, onAbort); documents.current = documents.current.filter(item => !ids.includes(item.id)); }
          finally { clearTimeout(languageTimer); }
        }}
        onRestore={async (ids, { signal }) => { await wait(signal, onAbort); documents.current = [...documents.current, ...initialDocuments.filter(item => ids.includes(item.id))]; }} />
      </section>
    </LocaleProvider>
    <output className="forms-preview-note" data-testid="registry-results">Profile: {profile.name}. Image: {avatar?.name ?? "None"}. Cancelled requests: {cancelled}.</output>
  </section>;
}
