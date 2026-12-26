import { useRef, useState } from "react";
import { Button, Checkbox, ConnectionStatus, LocaleProvider, RoleCapabilityEditor, type LocaleMessages, type TeamActionContext } from "@evenkit/ui";

type Language = "de" | "ar";
const messages: Record<Language, LocaleMessages> = {
  de: {
    roleCapabilityEditor: {
      capabilities: "Berechtigungen", eyebrow: "Rollenrechte", search: "Berechtigungen suchen", selected: count => `${count} ausgewählt`,
      groupCount: (selected, total) => `${selected} von ${total} ausgewählt`, clean: "Keine Änderungen", unsaved: (_count, formatted) => `${formatted} ungespeicherte Änderungen`,
      changes: (added, removed) => `${added} hinzugefügt · ${removed} entfernt`, reviewHint: "Vor dem Speichern prüfen.", review: "Änderungen prüfen", discard: "Änderungen verwerfen",
      confirmTitle: role => `Rechte für ${role} speichern?`, confirmDescription: "Prüfen Sie die hinzugefügten und entfernten Rechte.",
      add: "Hinzufügen", remove: "Entfernen", noAdditions: "Keine Ergänzungen", noRemovals: "Keine Entfernungen", saving: "Rechte werden gespeichert…",
      stopWaiting: "Warten beenden", cancel: "Abbrechen", retry: "Speichern wiederholen", save: "Rechte speichern", savedHeading: "Rolle gespeichert", saved: "Rechte gespeichert.",
      failedHeading: "Speichern fehlgeschlagen", discarded: "Entwurf verworfen.",
    },
    teamAction: { failed: "Die Aktion konnte nicht abgeschlossen werden. Versuchen Sie es erneut.", contextChanged: "Die Daten haben sich geändert. Prüfen Sie die aktuellen Angaben." },
    dialog: { close: "Dialog schließen" },
    connectionStatus: { offline: "Sie sind offline" },
    persistentBanner: { pending: action => `${action} läuft.`, completed: action => `${action} abgeschlossen.`, failed: "Die Anfrage ist fehlgeschlagen.", failureAnnouncement: message => `Aktion fehlgeschlagen. ${message}`, failedHeading: "Aktion fehlgeschlagen", retry: "Aktion wiederholen" },
  },
  ar: {
    roleCapabilityEditor: {
      capabilities: "الصلاحيات", eyebrow: "صلاحيات الدور", search: "البحث في الصلاحيات", selected: count => `المحدد ${count}`,
      groupCount: (selected, total) => `${selected} من ${total}`, clean: "لا توجد تغييرات", unsaved: (_count, formatted) => `${formatted} تغييرات غير محفوظة`,
      changes: (added, removed) => `${added} مضافة · ${removed} محذوفة`, reviewHint: "راجع التغييرات قبل الحفظ.", review: "مراجعة التغييرات", discard: "تجاهل التغييرات",
      confirmTitle: role => `حفظ صلاحيات ${role}؟`, confirmDescription: "راجع الصلاحيات المضافة والمحذوفة.",
      add: "إضافة", remove: "إزالة", noAdditions: "لا إضافات", noRemovals: "لا إزالة", saving: "جارٍ حفظ الصلاحيات…",
      stopWaiting: "إيقاف الانتظار", cancel: "إلغاء", retry: "إعادة الحفظ", save: "حفظ الصلاحيات", savedHeading: "تم حفظ الدور", saved: "تم حفظ الصلاحيات.",
      failedHeading: "تعذر حفظ الدور", discarded: "تم تجاهل المسودة.",
    },
    teamAction: { failed: "تعذر إكمال الإجراء. حاول مرة أخرى.", contextChanged: "تغيرت البيانات. راجع التفاصيل الحالية." },
    dialog: { close: "إغلاق النافذة" },
    connectionStatus: { offline: "أنت غير متصل" },
    persistentBanner: { pending: action => `جارٍ ${action}.`, completed: action => `اكتمل ${action}.`, failed: "تعذر تنفيذ الطلب.", failureAnnouncement: message => `فشل الإجراء. ${message}`, failedHeading: "فشل الإجراء", retry: "إعادة المحاولة" },
  },
};

function wait(signal: AbortSignal, onAbort: () => void) {
  return new Promise<void>((resolve, reject) => {
    const abort = () => { clearTimeout(timer); onAbort(); reject(new DOMException("Cancelled", "AbortError")); };
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, 900);
    if (signal.aborted) abort(); else signal.addEventListener("abort", abort, { once: true });
  });
}

export function LocalizedCompositionsPreview() {
  const [language, setLanguage] = useState<Language>("de");
  const [switchDuringSave, setSwitchDuringSave] = useState(false);
  const [roleSaves, setRoleSaves] = useState(0);
  const [connections, setConnections] = useState(0);
  const [cancelled, setCancelled] = useState(0);
  const attempts = useRef(0);
  const reconnectAttempts = useRef(0);
  const onAbort = () => setCancelled(count => count + 1);
  async function save(_next: unknown, { signal }: TeamActionContext) {
    const attempt = ++attempts.current;
    const languageTimer = switchDuringSave ? setTimeout(() => setLanguage("ar"), 200) : undefined;
    try {
      await wait(signal, onAbort);
      if (attempt === 1) throw null;
      setRoleSaves(count => count + 1);
      return { status: "success" as const };
    } finally { clearTimeout(languageTimer); }
  }
  const dir = language === "ar" ? "rtl" : "ltr";
  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized composition examples">
    <h3>Team actions across languages</h3>
    <p className="forms-preview-note">Review a role or reconnect while switching languages. The first request fails so you can try again; the pending work and selected permissions stay in place.</p>
    <div className="forms-preview-actions" role="group" aria-label="Composition language">
      <Button variant="outline" aria-pressed={language === "de"} onClick={() => setLanguage("de")}>Deutsch</Button>
      <Button variant="outline" aria-pressed={language === "ar"} onClick={() => setLanguage("ar")}>العربية</Button>
    </div>
    <Checkbox label="Switch to Arabic during the next role save" checked={switchDuringSave} onCheckedChange={value => setSwitchDuringSave(value === true)} />
    <LocaleProvider locale={language === "de" ? "de-DE" : "ar-EG"} dir={dir} messages={messages[language]}>
      <div className="forms-preview-stack" lang={language} dir={dir}>
        <RoleCapabilityEditor contextKey="localized-role" role={{ id: "editor", revision: "1", label: "Project editor", capabilityIds: ["read"] }}
          capabilities={[{ id: "read", label: "Read records" }, { id: "write", label: "Edit records" }]} onSave={save} />
        <ConnectionStatus contextKey="localized-connection" state="offline" actions={[{ id: "reconnect", label: "Reconnect", onAction: async ({ signal }) => {
          const attempt = ++reconnectAttempts.current;
          await wait(signal, onAbort);
          if (attempt === 1) throw new Error("   ");
        }, onSuccess: () => setConnections(count => count + 1) }]}>
          Your current work stays in this page. Reconnect before sending more changes.
        </ConnectionStatus>
      </div>
    </LocaleProvider>
    <output className="forms-preview-note" data-testid="composition-results">Role saves: {roleSaves}. Connections: {connections}. Cancelled requests: {cancelled}.</output>
  </section>;
}
