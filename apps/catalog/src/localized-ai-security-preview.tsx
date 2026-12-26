import { useRef, useState } from "react";
import { AiChatWorkflow, Button, Checkbox, LocaleProvider, SecuritySettings, type AiWorkflowConversation, type ApiKeyMetadata, type LocaleMessages } from "@evenkit/ui";

type Language = "de" | "ar";
const messages: Record<Language, LocaleMessages> = {
  de: {
    aiChatWorkflow: {
      conversation: "Unterhaltung", rename: "Umbenennen", archive: "Archivieren", messages: "Nachrichten", user: "Sie", assistant: "Assistent", editing: "Bearbeitung", editMessage: "Nachricht bearbeiten",
      message: "Nachricht", send: "Nachricht senden", resend: "Erneut senden", retry: "Nachricht wiederholen", stop: "Anhalten", waiting: "Antwort wird erwartet…",
      received: "Antwort erhalten.", stopped: "Warten beendet. Ihre Nachricht bleibt erhalten.", sendFailure: message => `${message} Ihre Nachricht bleibt erhalten.`,
      feedback: "Antwort bewerten", helpful: "Hilfreich", unhelpful: "Nicht hilfreich", feedbackSaved: "Bewertung gespeichert.",
      contextCount: (_count, formatted) => `${formatted} Quellen`, renameTitle: "Unterhaltung umbenennen", renameDescription: "Wählen Sie einen wiedererkennbaren Titel.",
      title: "Titel der Unterhaltung", cancel: "Abbrechen", saveTitle: "Titel speichern", renamed: "Unterhaltung umbenannt.",
      archiveTitle: "Unterhaltung archivieren?", archiveDescription: "Die Unterhaltung wird aus Ihrer aktiven Liste entfernt.", confirmArchive: "Unterhaltung archivieren", archivedMessage: "Diese Unterhaltung ist archiviert.",
      editingTitle: "Nachricht bearbeiten", editingDescription: "Erneutes Senden ersetzt die Nachricht und erstellt die Antwort neu.", cancelEdit: "Bearbeitung abbrechen",
    },
    modelContextSelector: { model: "Modell", context: "Quellen" },
    toolExecutionCard: { approval: "Freigabe erforderlich", requestDetails: "Anfragedetails", approvalDescription: "Prüfen Sie die Anfrage vor der Freigabe.", approve: "Freigeben", deny: "Ablehnen", submitting: "Wird gesendet", pending: "Aktion wird gesendet…", success: "Abgeschlossen", denied: "Abgelehnt" },
    teamAction: { failed: "Die Aktion ist fehlgeschlagen." }, dialog: { close: "Dialog schließen" },
    securitySettings: {
      title: "Sicherheit", description: account => `Zugriff auf ${account} verwalten.`, sessions: "Sitzungen", sessionsDescription: "Angemeldete Geräte prüfen.", noSessions: "Keine Sitzungen", noSessionsDescription: "Angemeldete Geräte erscheinen hier.",
      keys: "API-Schlüssel", keysDescription: "Diensten Zugriff gewähren.", noKeys: "Keine Schlüssel", noKeysDescription: "Erstellen Sie einen Schlüssel für Ihren Dienst.",
      applications: "Anwendungen", applicationsDescription: "Verbundene Dienste verwalten.", noApplications: "Keine Anwendungen", noApplicationsDescription: "Verfügbare Dienste erscheinen hier.",
      deleteAccount: "Konto löschen", deleteDescription: "Dauerhafte Löschung anfordern.", deleteReview: account => <>Prüfen Sie die Löschung von {account}.</>,
      deleteTitle: "Konto löschen?", deletionDescription: "Das Konto und seine Daten werden dauerhaft gelöscht.", account: "Konto", confirmInput: value => `${value} zur Bestätigung eingeben`, confirmDelete: "Konto dauerhaft löschen", cancel: "Abbrechen", processing: "Anfrage wird verarbeitet…",
      deletionRequested: "Löschung angefordert", deletionCompleted: "Die Löschanfrage wurde abgeschlossen.", created: "Erstellt", lastUsed: "Zuletzt verwendet", notUsed: "Noch nicht verwendet", revoke: "Widerrufen", revokeName: name => `${name} widerrufen`,
    },
    apiKeyCreation: { create: "API-Schlüssel erstellen", name: "Schlüsselname", submit: "Schlüssel erstellen", pending: "Schlüssel wird erstellt…", cancel: "Abbrechen", invalidResponse: "Kein Schlüssel erhalten. Aktualisieren Sie die Liste vor einem neuen Versuch.", reveal: "API-Schlüssel kopieren", revealDescription: "Speichern Sie den einmalig sichtbaren Schlüssel vor dem Schließen.", description: "Benennen Sie den Verwendungszweck.", created: "Erstellt", key: "API-Schlüssel", copy: "Schlüssel kopieren", done: "Schlüssel verbergen" },
  },
  ar: {
    aiChatWorkflow: {
      conversation: "محادثة", rename: "إعادة التسمية", archive: "أرشفة", messages: "الرسائل", user: "أنت", assistant: "المساعد", editing: "قيد التعديل", editMessage: "تعديل الرسالة",
      message: "رسالة", send: "إرسال الرسالة", resend: "إعادة الإرسال", retry: "إعادة المحاولة", stop: "إيقاف", waiting: "بانتظار الرد…",
      received: "تم استلام الرد.", stopped: "تم إيقاف الانتظار. رسالتك محفوظة.", sendFailure: message => `${message} رسالتك محفوظة.`,
      feedback: "تقييم الرد", helpful: "مفيد", unhelpful: "غير مفيد", feedbackSaved: "تم حفظ التقييم.",
      contextCount: (_count, formatted) => `${formatted} مصادر`, renameTitle: "إعادة تسمية المحادثة", renameDescription: "اختر عنواناً يسهل العثور عليه.",
      title: "عنوان المحادثة", cancel: "إلغاء", saveTitle: "حفظ العنوان", renamed: "تمت إعادة تسمية المحادثة.",
      archiveTitle: "أرشفة المحادثة؟", archiveDescription: "ستُزال المحادثة من القائمة النشطة.", confirmArchive: "أرشفة المحادثة", archivedMessage: "هذه المحادثة مؤرشفة.",
      editingTitle: "تعديل رسالة", editingDescription: "إعادة الإرسال تستبدل الرسالة وتنشئ رداً جديداً.", cancelEdit: "إلغاء التعديل",
    },
    modelContextSelector: { model: "النموذج", context: "السياق" },
    toolExecutionCard: { approval: "الموافقة مطلوبة", requestDetails: "تفاصيل الطلب", approvalDescription: "راجع الطلب قبل الموافقة عليه.", approve: "موافقة", deny: "رفض", submitting: "جارٍ الإرسال", pending: "جارٍ إرسال الإجراء…", success: "مكتمل", denied: "مرفوض" },
    teamAction: { failed: "فشل الإجراء." }, dialog: { close: "إغلاق النافذة" },
    securitySettings: {
      title: "الأمان", description: account => `إدارة الوصول إلى ${account}.`, sessions: "الجلسات", sessionsDescription: "راجع الأجهزة المسجلة.", noSessions: "لا توجد جلسات", noSessionsDescription: "ستظهر الأجهزة المسجلة هنا.",
      keys: "مفاتيح API", keysDescription: "امنح الخدمات حق الوصول.", noKeys: "لا توجد مفاتيح", noKeysDescription: "أنشئ مفتاحاً لخدمتك.",
      applications: "التطبيقات", applicationsDescription: "إدارة الخدمات المتصلة.", noApplications: "لا توجد تطبيقات", noApplicationsDescription: "ستظهر الخدمات المتاحة هنا.",
      deleteAccount: "حذف الحساب", deleteDescription: "طلب الحذف الدائم.", deleteReview: account => <>راجع حذف {account}.</>,
      deleteTitle: "حذف الحساب؟", deletionDescription: "سيُحذف الحساب وبياناته نهائياً.", account: "الحساب", confirmInput: value => `اكتب ${value} للتأكيد`, confirmDelete: "حذف الحساب نهائياً", cancel: "إلغاء", processing: "جارٍ تنفيذ الطلب…",
      deletionRequested: "تم طلب الحذف", deletionCompleted: "اكتمل طلب حذف الحساب.", created: "تاريخ الإنشاء", lastUsed: "آخر استخدام", notUsed: "غير مستخدم", revoke: "إبطال", revokeName: name => `إبطال ${name}`,
    },
    apiKeyCreation: { create: "إنشاء مفتاح API", name: "اسم المفتاح", submit: "إنشاء المفتاح", pending: "جارٍ إنشاء المفتاح…", cancel: "إلغاء", invalidResponse: "لم يتم استلام مفتاح. حدّث القائمة قبل المحاولة مجدداً.", reveal: "نسخ مفتاح API", revealDescription: "احفظ المفتاح الذي يظهر مرة واحدة قبل الإغلاق.", description: "اختر اسماً يوضح استخدام المفتاح.", created: "تم الإنشاء", key: "مفتاح API", copy: "نسخ المفتاح", done: "إخفاء المفتاح" },
  },
};

function wait(signal: AbortSignal, cancelled: () => void) {
  return new Promise<void>((resolve, reject) => {
    const abort = () => { clearTimeout(timer); cancelled(); reject(new DOMException("Cancelled", "AbortError")); };
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, 900);
    if (signal.aborted) abort(); else signal.addEventListener("abort", abort, { once: true });
  });
}

export function LocalizedAiSecurityPreview() {
  const [language, setLanguage] = useState<Language>("de");
  const [cancelled, setCancelled] = useState(0);
  const [sent, setSent] = useState(0);
  const attempts = useRef(0);
  const [conversation, setConversation] = useState<AiWorkflowConversation>({ id: "localized", title: "Project review", messages: [
    { id: "assistant", role: "assistant", content: "Review the project notes before sending your next message.", tools: [{ id: "tool", title: "Read project notes", status: "approval", input: "Project notes" }] },
  ] });
  const [modelId, setModelId] = useState("model");
  const [contextIds, setContextIds] = useState<readonly string[]>(["notes"]);
  return <><section className="forms-preview-stack forms-preview-secondary" aria-label="Localized AI examples">
    <h3>Conversation actions across languages</h3>
    <p className="forms-preview-note">Change languages while editing or sending a message. The first send fails so you can retry the same draft.</p>
    <div className="forms-preview-actions" role="group" aria-label="AI example language">
      <Button variant="outline" aria-pressed={language === "de"} onClick={() => setLanguage("de")}>Deutsch</Button>
      <Button variant="outline" aria-pressed={language === "ar"} onClick={() => setLanguage("ar")}>العربية</Button>
    </div>
    <LocaleProvider locale={language === "de" ? "de-DE" : "ar-EG"} dir={language === "ar" ? "rtl" : "ltr"} messages={messages[language]}>
      <AiChatWorkflow contextKey="localized-ai" conversation={conversation} models={[{ value: "model", label: "Project model" }]} modelId={modelId} onModelChange={setModelId}
        contexts={[{ id: "notes", label: "Project notes" }]} contextIds={contextIds} onContextChange={setContextIds}
        onSend={async (request, { signal }) => {
          const attempt = ++attempts.current;
          await wait(signal, () => setCancelled(count => count + 1));
          if (attempt === 1) throw null;
          setConversation(current => ({ ...current, messages: [...current.messages, { id: `user-${attempt}`, role: "user", content: request.content }] }));
          setSent(count => count + 1);
        }}
        onRename={async title => { setConversation(current => ({ ...current, title })); }}
        onArchive={async () => { setConversation(current => ({ ...current, archived: true })); }}
        onFeedback={async (id, feedback) => { setConversation(current => ({ ...current, messages: current.messages.map(message => message.id === id ? { ...message, feedback } : message) })); }}
        onToolAction={async (id, action) => { setConversation(current => ({ ...current, messages: current.messages.map(message => ({ ...message, ...(message.tools ? { tools: message.tools.map(tool => tool.id === id ? { ...tool, status: action === "deny" ? "denied" : "success" } : tool) } : {}) })) })); }} />
    </LocaleProvider>
    <output className="forms-preview-note" data-testid="localized-ai-results">Sent messages: {sent}. Cancelled requests: {cancelled}.</output>
  </section><LocalizedSecurityExample /></>;
}

function LocalizedSecurityExample() {
  const [language, setLanguage] = useState<Language>("de");
  const [switchDuringCreate, setSwitchDuringCreate] = useState(false);
  const [keys, setKeys] = useState<readonly ApiKeyMetadata[]>([]);
  const [deleted, setDeleted] = useState(0);
  const [cancelled, setCancelled] = useState(0);
  const attempts = useRef(0);
  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized security examples">
    <h3>Security confirmations across languages</h3>
    <p className="forms-preview-note">Create a sample key or confirm a demo account deletion. The first creation returns an incomplete response so you can check recovery. No external account is changed.</p>
    <div className="forms-preview-actions" role="group" aria-label="Security example language">
      <Button variant="outline" aria-pressed={language === "de"} onClick={() => setLanguage("de")}>Deutsch</Button>
      <Button variant="outline" aria-pressed={language === "ar"} onClick={() => setLanguage("ar")}>العربية</Button>
    </div>
    <Checkbox label="Switch to Arabic during key creation" checked={switchDuringCreate} onCheckedChange={value => setSwitchDuringCreate(value === true)} />
    <LocaleProvider locale={language === "de" ? "de-DE" : "ar-EG"} dir={language === "ar" ? "rtl" : "ltr"} messages={messages[language]}>
      <SecuritySettings contextKey="localized-security" accountName="Demo workspace" sessions={[]} apiKeys={keys} applications={[]}
        onRevokeSession={async () => {}} onApplicationAction={async () => {}}
        onRevokeApiKey={async id => { setKeys(current => current.filter(key => key.id !== id)); }}
        onCreateApiKey={async (name, { signal }) => {
          const attempt = ++attempts.current;
          const languageTimer = switchDuringCreate ? setTimeout(() => setLanguage("ar"), 200) : undefined;
          try {
            await wait(signal, () => setCancelled(count => count + 1));
            if (attempt === 1) return { id: "", secret: "" };
            const id = `key-${attempt}`;
            setKeys(current => [...current, { id, name, prefix: "demo_key", createdAt: "Today" }]);
            return { id, secret: "demo_key_example_only_1234" };
          } finally { clearTimeout(languageTimer); }
        }}
        onDeleteAccount={async ({ signal }) => { await wait(signal, () => setCancelled(count => count + 1)); setDeleted(count => count + 1); }} />
    </LocaleProvider>
    <output className="forms-preview-note" data-testid="localized-security-results">Created keys: {keys.length}. Deletion requests: {deleted}. Cancelled requests: {cancelled}.</output>
  </section>;
}
