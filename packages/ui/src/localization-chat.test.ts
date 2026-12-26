import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChatMarkdown } from "./chat-markdown.js";
import { ChatSources } from "./chat-sources.js";
import { CodeBlock } from "./code-block.js";
import { ChatPanel, ChatWidget } from "./chat.js";
import { defaultChatLabels, type ChatPanelProps } from "./chat-types.js";
import { LocaleProvider, type LocaleMessages } from "./localization.js";

const props: ChatPanelProps = {
  messages: [{ id: "one", role: "assistant", content: "Host response" }],
  conversations: [{ id: "thread", title: "Host title" }], value: "1234", maxLength: 4,
  onValueChange: () => undefined, onSend: () => undefined, onDeleteConversation: () => undefined,
};
const messages: LocaleMessages = { chat: {
  title: "Assistent", launcher: "Chat öffnen", send: "Senden", assistant: "Hilfe", history: "Verlauf",
  deleteChatLabel: title => `${title} entfernen`, characterLimitLabel: (maximum, locale) => `${new Intl.NumberFormat(locale).format(maximum)} Zeichen erreicht`,
} };

describe("chat localization", () => {
  it("keeps provider-free English and legacy full ChatLabels objects compatible", () => {
    const html = renderToStaticMarkup(createElement(ChatPanel, { ...props, labels: defaultChatLabels }));
    expect(html).toContain('aria-label="Send message"');
    expect(html).toContain('aria-label="Delete chat: Host title"');
    expect(html).toContain("Character limit reached (4)");
    expect(html).not.toContain('dir="ltr"');
    expect(renderToStaticMarkup(createElement(ChatWidget, props))).toContain("Open chat");
  });

  it("resolves shared interface labels and whole messages without translating host content", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages }, createElement(ChatPanel, props)));
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('aria-label="Senden"');
    expect(html).toContain('aria-label="Host title entfernen"');
    expect(html).toContain("4 Zeichen erreicht");
    expect(html).toContain("Host response");
    expect(html).toContain('class="pk-chat-title">Assistent');
    expect(renderToStaticMarkup(createElement(LocaleProvider, { messages }, createElement(ChatWidget, props)))).toContain("Chat öffnen");
  });

  it("preserves singular props and legacy string overrides over provider functions", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { messages, dir: "rtl" }, createElement(ChatPanel, {
      ...props, dir: "ltr", title: "Host assistant", labels: { send: "Send locally", deleteChat: "Remove", characterLimit: "Local cap" },
    })));
    expect(html).toContain('aria-label="Send locally"');
    expect(html).toContain('aria-label="Remove: Host title"');
    expect(html).toContain("Local cap (4)");
    expect(html).toContain('class="pk-chat-title">Host assistant');
    expect(html).toContain('dir="ltr"');
    expect(renderToStaticMarkup(createElement(LocaleProvider, { messages }, createElement(ChatWidget, { ...props, launcherLabel: "Host launcher" })))).toContain("Host launcher");
  });

  it("localizes source names and Markdown chrome while retaining code direction and overrides", () => {
    const rich: LocaleMessages = {
      chatSources: { sources: "Quellen", previewLabel: title => `${title} ansehen` },
      codeBlock: { code: "Codebereich", copy: "Code kopieren", plainText: "Text" },
      chatMarkdown: { table: "Nachrichtentabelle", imageLabel: alt => `Ausgelassenes Bild: ${alt}`, footnotes: "Anmerkungen", footnoteBackLabel: index => `Zurück zu ${index + 1}` },
    };
    const markdown = "![Host alt](/image.png)\n\n| Host header |\n| --- |\n| Host value |\n\nHost reference[^note]\n\n[^note]: Host footnote";
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: rich },
      createElement(ChatSources, { sources: [{ id: "source", title: "Host source", preview: "Host excerpt" }] }),
      createElement(ChatMarkdown, { content: markdown }),
      createElement(CodeBlock, { code: "const host = 1;", labels: { copy: "Host copy" } })));
    expect(html).toContain('aria-label="Host source ansehen"');
    expect(html).toContain('aria-label="Nachrichtentabelle"');
    expect(html).toContain("Ausgelassenes Bild: Host alt");
    expect(html).toContain('aria-label="Zurück zu 1"');
    expect(html).toContain('aria-label="Host copy"');
    expect(html).toMatch(/<pre dir="ltr"[^>]*aria-label="Codebereich"/);
    expect(html).toContain("const host = 1;");
    const local = renderToStaticMarkup(createElement(LocaleProvider, { messages: rich },
      createElement(ChatSources, { sources: [{ id: "source", title: "Host source", preview: "Host excerpt" }], labels: { preview: "Local preview" } }),
      createElement(ChatMarkdown, { content: markdown, labels: { image: "Local omission" } })));
    expect(local).toContain('aria-label="Local preview: Host source"');
    expect(local).toContain("Local omission: Host alt");
  });

});
