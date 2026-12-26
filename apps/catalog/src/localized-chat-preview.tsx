import { useEffect, useRef, useState } from "react";
import { Button, ChatWidget, LocaleProvider, type ChatMessage, type ChatStatus, type LocaleMessages } from "@evenkit/ui";

const german: LocaleMessages = {
  chat: {
    title: "Projekthilfe", launcher: "Projekthilfe öffnen", assistant: "Assistenz", user: "Sie", message: "Nachricht",
    placeholder: "Nachricht schreiben…", send: "Nachricht senden", stop: "Antwort stoppen", retry: "Antwort erneut versuchen",
    copy: "Antwort kopieren", copied: "Kopiert", copyFailed: "Kopieren fehlgeschlagen.", responding: "Antwort wird vorbereitet…",
    error: "Die Antwort konnte nicht abgeschlossen werden.", history: "Chatverlauf", showHistory: "Chatverlauf zeigen",
    hideHistory: "Chatverlauf ausblenden", searchChats: "Chats durchsuchen", noChats: "Noch keine Chats.",
    noMatches: "Keine passenden Chats.", newChat: "Neuer Chat", deleteChat: "Chat löschen", deleteChatLabel: title => `${title} löschen`,
    maximize: "Chat vergrößern", restore: "Chat verkleinern", close: "Chat schließen", conversation: "Unterhaltung",
    jumpToLatest: "Zur neuesten Nachricht", composerHint: "Enter zum Senden · Umschalt + Enter für eine neue Zeile",
    characterLimitLabel: (maximum, locale) => `${new Intl.NumberFormat(locale).format(maximum)} Zeichen erreicht`,
    attachments: "Anhänge", attachmentsPending: "Warten Sie auf die Dateien oder entfernen Sie sie vor dem Senden.",
  },
  chatSources: { sources: "Quellen", preview: "Vorschau", previewLabel: title => `${title} ansehen`, close: "Vorschau schließen", unavailable: "Quelle nicht verfügbar" },
  codeBlock: { code: "Codebereich", plainText: "Text", copy: "Code kopieren", copying: "Code wird kopiert…", copied: "Code kopiert.", copyFailed: "Code konnte nicht kopiert werden." },
  chatMarkdown: { table: "Nachrichtentabelle", image: "Bild ausgelassen", footnotes: "Anmerkungen", footnoteBackLabel: index => `Zurück zu Verweis ${index + 1}` },
  chatAttachments: { label: "Dateianhänge", unavailable: "Datei nicht verfügbar" },
};
const initial: readonly ChatMessage[] = [{
  id: "welcome", role: "assistant", format: "markdown", content: "Host response\n\n```js\nconst project = 'Workshop';\n```",
  sources: [{ id: "guide", title: "Host project guide", href: "https://example.com/guide", preview: "Host supplied source excerpt." }],
  attachments: [{ id: "file", name: "Host brief.pdf", unavailable: true }],
}];

export function LocalizedChatPreview() {
  const [translated, setTranslated] = useState(true);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState(initial);
  const [status, setStatus] = useState<ChatStatus>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function stop() { clearTimeout(timer.current); setStatus("idle"); }
  function send(value: string) {
    clearTimeout(timer.current); setDraft(""); setStatus("submitted");
    setMessages(current => [...current, { id: `question-${current.length}`, role: "user", content: value }]);
    timer.current = setTimeout(() => {
      setMessages(current => [...current, { id: `response-${current.length}`, role: "assistant", content: "Host response completed." }]);
      setStatus("idle");
    }, 900);
  }
  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized chat examples">
    <header className="forms-preview-header"><h3>Chat and source previews</h3><p>Change interface language inside the chat while keeping the draft, messages, and pending response.</p></header>
    <LocaleProvider locale={translated ? "de-DE" : "en-US"} dir={translated ? "rtl" : "ltr"} messages={translated ? german : {}}>
      <ChatWidget messages={messages} value={draft} onValueChange={setDraft} onSend={send} status={status} onStop={stop}
        footer={<Button size="sm" variant="outline" onClick={() => setTranslated(current => !current)}>{translated ? "Use English chat labels" : "Use German chat labels"}</Button>} />
    </LocaleProvider>
  </section>;
}
