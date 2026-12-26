import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AiChatWorkflow, ModelContextSelector, ToolExecutionCard, type ToolExecutionStatus } from "./ai-workflows.js";
import { LocaleProvider, type LocaleMessages } from "./localization.js";
import { ApiKeyCreation, SecuritySettings } from "./security-settings.js";

const noop = () => {};
const done = async () => {};

describe("localized AI workflows", () => {
  it("translates tool states and approval actions without replacing host request content", () => {
    const statuses: readonly [ToolExecutionStatus, string][] = [["approval", "Freigabe nötig"], ["running", "Läuft"], ["success", "Fertig"], ["error", "Fehlgeschlagen"], ["denied", "Abgelehnt"]];
    for (const [status, translated] of statuses) {
      const html = renderToStaticMarkup(createElement(LocaleProvider, { dir: "rtl", messages: { toolExecutionCard: {
        approval: "Freigabe nötig", running: "Läuft", success: "Fertig", error: "Fehlgeschlagen", denied: "Abgelehnt", requestDetails: "Anfrage", approve: "Zulassen", deny: "Ablehnen",
      } } }, createElement(ToolExecutionCard, { contextKey: "host", execution: { id: "tool", title: "Host tool", status, input: "Host input", output: "Host output", error: "Host failure" }, onAction: done })));
      for (const text of [translated, "Anfrage", "Host tool", "Host input"]) expect(html).toContain(text);
      expect(html).toMatch(/dir="rtl"[^>]*class="pk-tool-execution"/);
      if (status === "approval") for (const text of ["Zulassen", "Ablehnen"]) expect(html).toContain(text);
      if (status === "error") expect(html).toContain("Host failure");
      if (status === "success") expect(html).toContain("Host output");
    }
  });

  it("merges selector labels and preserves host model and context names", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { dir: "rtl", messages: { modelContextSelector: { model: "Modell", context: "Quellen", unavailable: id => `Fehlende Quelle ${id}` } } },
      createElement(ModelContextSelector, { models: [{ value: "model", label: "Host model" }], modelId: "model", onModelChange: noop, contexts: [{ id: "context", label: "Host context" }], contextIds: ["context", "missing"], onContextChange: noop, dir: "ltr", labels: { context: "Local sources" } })));
    for (const text of ["Modell", "Local sources", "Fehlende Quelle missing", "Host context"]) expect(html).toContain(text);
    expect(html).not.toContain('dir="rtl"');
    expect(html).toMatch(/dir="ltr" class="pk-ai-configuration"/);
  });

  it("localizes workflow controls and source counts while preserving conversation content", () => {
    const messages: LocaleMessages = {
      aiChatWorkflow: { conversation: "محادثة", rename: "إعادة التسمية", archive: "أرشفة", user: "المستخدم", assistant: "المساعد", editMessage: "تعديل الرسالة", feedback: "تقييم الرد", helpful: "مفيد", unhelpful: "غير مفيد", message: "رسالة", send: "إرسال", contextCount: (_count, formatted) => `${formatted} مصادر` },
      modelContextSelector: { model: "النموذج", context: "السياق" }, toolExecutionCard: { approval: "بانتظار الموافقة", approve: "موافقة" },
    };
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "ar-EG", dir: "rtl", messages }, createElement(AiChatWorkflow, {
      contextKey: "host", conversation: { id: "chat", title: "Host conversation", messages: [{ id: "user", role: "user", content: "Host prompt" }, { id: "assistant", role: "assistant", content: "Host answer", tools: [{ id: "tool", title: "Host tool", status: "approval" }] }] },
      models: [{ value: "model", label: "Host model" }], modelId: "model", onModelChange: noop, contexts: [{ id: "context", label: "Host context" }], contextIds: ["context"], onContextChange: noop,
      onSend: done, onRename: done, onArchive: done, onFeedback: done, onToolAction: done, toolLabels: { approve: "Local approval" },
    })));
    for (const text of ["محادثة", "إعادة التسمية", "أرشفة", "المستخدم", "المساعد", "تعديل الرسالة", "تقييم الرد", "مفيد", "غير مفيد", "إرسال", "١ مصادر", "Host conversation", "Host prompt", "Host answer", "Host tool", "Local approval"]) expect(html).toContain(text);
    expect(html).toMatch(/dir="rtl"[^>]*class="pk-ai-workflow"/);
  });
});

describe("localized security settings", () => {
  const callbacks = { onRevokeSession: done, onCreateApiKey: async () => ({ id: "created", secret: "example-only" }), onRevokeApiKey: done, onApplicationAction: done, onDeleteAccount: done };

  it("translates statuses, metadata and action names while retaining account and service content", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "ar-EG", dir: "rtl", messages: {
      securitySettings: { title: "الأمان", sessions: "الجلسات", keys: "المفاتيح", applications: "التطبيقات", currentDevice: "الجهاز الحالي", location: "الموقع", lastActive: "آخر نشاط", created: "تاريخ الإنشاء", notUsed: "غير مستخدم", reconnectRequired: "إعادة الاتصال مطلوبة", reconnectName: name => `إعادة توصيل ${name}`, revokeName: name => `إبطال ${name}`, deleteAccount: "حذف الحساب" },
      apiKeyCreation: { create: "إنشاء مفتاح" },
    } }, createElement(SecuritySettings, {
      ...callbacks, contextKey: "host", accountName: "Host account", sessions: [{ id: "session", device: "Host device", location: "Host location", lastActive: "Host timestamp", current: true }],
      apiKeys: [{ id: "key", name: "Host key", prefix: "pk_host", createdAt: "Host creation time" }], applications: [{ id: "app", name: "Host service", description: "Host description", status: "expired" }], apiKeyLabels: { create: "Local create" },
    })));
    for (const text of ["الأمان", "الجلسات", "المفاتيح", "التطبيقات", "الجهاز الحالي", "الموقع", "آخر نشاط", "تاريخ الإنشاء", "غير مستخدم", "إعادة الاتصال مطلوبة", "حذف الحساب", "Host account", "Host device", "Host location", "Host timestamp", "Host key", "Host creation time", "Host service", "Host description", "Local create"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="إعادة توصيل Host service"');
    expect(html).toContain('aria-label="إبطال Host device"');
    expect(html).toContain('aria-label="إبطال Host key"');
    expect(html).toMatch(/dir="rtl"[^>]*class="pk-security-settings"/);
    expect(html.match(/class="pk-security-count">١<\/span>/g)).toHaveLength(3);
  });

  it("keeps empty-state and API-key creation overrides separate from provider fallbacks", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { messages: {
      securitySettings: { noSessions: "Keine Sitzungen", noKeys: "Keine Schlüssel", noApplications: "Keine Dienste" }, apiKeyCreation: { create: "Schlüssel erstellen" },
    } }, createElement(SecuritySettings, { ...callbacks, contextKey: "host", accountName: "Host account", sessions: [], apiKeys: [], applications: [], labels: { noKeys: "Local empty keys" } })));
    for (const text of ["Keine Sitzungen", "Local empty keys", "Keine Dienste", "Schlüssel erstellen"]) expect(html).toContain(text);
    expect(html).not.toContain("Keine Schlüssel");
    const standalone = renderToStaticMarkup(createElement(LocaleProvider, { messages: { apiKeyCreation: { create: "Provider create" } } }, createElement(ApiKeyCreation, { contextKey: "host", onCreate: callbacks.onCreateApiKey, labels: { create: "Instance create" } })));
    expect(standalone).toContain("Instance create");
    expect(standalone).not.toContain("Provider create");
  });
});
