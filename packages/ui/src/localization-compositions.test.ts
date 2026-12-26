import { createElement, createRef, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InvitationAcceptance, type InvitationAcceptanceStatus } from "./invitation-acceptance.js";
import { ActivityTimeline } from "./activity-timeline.js";
import { AuditViewer } from "./audit-viewer.js";
import { LocaleProvider, type LocaleMessages } from "./localization.js";
import { RoleCapabilityEditor } from "./role-capability-editor.js";
import { NotificationList } from "./notifications.js";
import { ConnectionStatus, PersistentBanner, PresenceIndicator, UnreadIndicator } from "./persistent-feedback.js";
import { TeamMembers } from "./team-members.js";
import { AppearancePreferences, SettingsLayout, WorkspaceSwitcher } from "./workspace-settings.js";

const saved = async () => ({ status: "success" as const });
const noop = () => {};
const invitation = { id: "invite", revision: "1", teamName: "Host team", email: "host@example.com", roleLabel: "Host role", status: "ready" as const, expiresAt: "2026-11-19T12:00:00Z" };

describe("localized workspace and team compositions", () => {
  it("merges workspace labels while keeping legacy names and host content", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { messages: {
      workspaceSwitcher: { switchWorkspace: "Arbeitsbereich wechseln", chooseWorkspace: "Auswählen" },
      settingsLayout: { navigation: "Einstellungen" },
      appearancePreferences: { colorMode: "Farbmodus", system: "Automatisch", density: "Dichte", colorTheme: "Farbthema" },
    } }, createElement(Fragment, null,
      createElement(WorkspaceSwitcher, { workspaces: [{ id: "host", name: "Host workspace" }], value: "host", onValueChange: noop }),
      createElement(WorkspaceSwitcher, { workspaces: [], value: "", onValueChange: noop, label: "Explicit switch", labels: { noWorkspace: "Keiner" } }),
      createElement(SettingsLayout, { items: [{ id: "host", label: "Host section" }], activeId: "host", onNavigate: noop }),
      createElement(SettingsLayout, { items: [], activeId: "", onNavigate: noop, navigationLabel: "Explicit navigation", labels: { navigation: "Local sections" } }),
      createElement(AppearancePreferences, { value: { theme: "neutral", mode: "system" }, onValueChange: noop, labels: { colorMode: "Local mode" } }),
    )));
    for (const text of ["Host workspace", "Host section", "Automatisch", "Dichte", "Farbthema", "Local mode"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="Arbeitsbereich wechseln: Host workspace"');
    expect(html).toContain('aria-label="Explicit switch: Keiner"');
    expect(html).toContain('aria-label="Einstellungen"');
    expect(html).toContain('aria-label="Explicit navigation"');
    expect(html).not.toContain("Local sections");
  });

  it("translates invitation statuses and their available actions without changing host details", () => {
    const messages: LocaleMessages = { invitationAcceptance: {
      readyTitle: "Bereit", signedOutTitle: "Anmelden zuerst", accountMismatchTitle: "Konto prüfen", expiredTitle: "Abgelaufen", revokedTitle: "Zurückgezogen", alreadyAcceptedTitle: "Bereits beigetreten",
      readyMessage: "Details prüfen", signedOutMessage: "Bitte anmelden", accountMismatchMessage: "Anderes Konto verwenden", expiredMessage: "Neu anfordern", revokedMessage: "Team kontaktieren", alreadyAcceptedMessage: "Weiter geht es",
      accept: "Beitreten", signIn: "Anmelden", switchAccount: "Konto wechseln", requestReplacement: "Neue Einladung", continue: "Zum Team", team: "Arbeitsgruppe",
    } };
    const cases: readonly [InvitationAcceptanceStatus, string, string][] = [
      ["ready", "Bereit", "Beitreten"], ["signed-out", "Anmelden zuerst", "Anmelden"], ["account-mismatch", "Konto prüfen", "Konto wechseln"],
      ["expired", "Abgelaufen", "Neue Einladung"], ["revoked", "Zurückgezogen", "Neue Einladung"], ["already-accepted", "Bereits beigetreten", "Zum Team"],
    ];
    for (const [status, title, action] of cases) {
      const html = renderToStaticMarkup(createElement(LocaleProvider, { messages }, createElement(InvitationAcceptance, {
        contextKey: "host", invitation: { ...invitation, status }, timeZone: "UTC", onAccept: saved,
        onSignIn: noop, onSwitchAccount: noop, onRequestReplacement: noop, onContinue: noop,
      })));
      for (const text of [title, action, "Arbeitsgruppe", "Host team", "Host role", "host@example.com"]) expect(html).toContain(text);
    }
  });

  it("uses provider formatting locale while explicit invitation locale and labels win", () => {
    const render = (locale?: string) => renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", messages: { invitationAcceptance: { readyTitle: "Provider title" } } }, createElement(InvitationAcceptance, {
      contextKey: "host", invitation, timeZone: "UTC", onAccept: saved, ...(locale ? { locale } : {}), labels: { readyTitle: "Local title" },
    })));
    for (const locale of ["de-DE", "en-US"]) {
      const html = render(locale === "de-DE" ? undefined : locale);
      const date = new Intl.DateTimeFormat(locale, { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" }).format(new Date(invitation.expiresAt));
      expect(html).toContain(date);
      expect(html).toContain("Local title");
      expect(html).not.toContain("Provider title");
    }
  });

  it("counts listed grants only and translates editor chrome while retaining unknown host permissions", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "ar-EG", messages: { roleCapabilityEditor: {
      capabilities: "القدرات", selected: count => `المحدد ${count}`, groupCount: (selected, total) => `${selected} من ${total}`,
      search: "البحث", review: "مراجعة", clean: "محفوظ", unknownHeading: "منح إضافية",
    } } }, createElement(RoleCapabilityEditor, {
      contextKey: "host", role: { id: "role", revision: "1", label: "Host role", capabilityIds: ["known", "legacy"] },
      capabilities: [{ id: "known", label: "Host capability", description: "Host description" }], onSave: saved,
    })));
    for (const text of ["المحدد ١", "١ من ١", "القدرات", "البحث", "مراجعة", "محفوظ", "منح إضافية", "Host role", "Host capability", "Host description", "legacy"]) expect(html).toContain(text);
  });

  it("localizes invitation table labels, action names and counts without translating role data", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "ar-EG", messages: { teamMembers: {
      title: team => `فريق ${team}`, pendingCount: count => `قيد الانتظار ${count}`, pendingStatus: "معلق", email: "البريد", invitationsCaption: "الدعوات",
      resendFor: email => `إعادة إرسال ${email}`, resend: "إعادة إرسال", refresh: "تحديث",
    } } }, createElement(TeamMembers, {
      contextKey: "host", teamName: "Host team", roles: [{ id: "role", label: "Host role" }],
      loadMembers: async () => ({ data: [], total: 0 }), invitations: [{ id: "invite", email: "host@example.com", roleId: "role", status: "pending", revision: "1", expiresAt: invitation.expiresAt }],
      timeZone: "UTC", onResend: saved,
    })));
    for (const text of ["فريق Host team", "قيد الانتظار ١", "معلق", "البريد", "الدعوات", "Host role", "host@example.com"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="إعادة إرسال host@example.com"');
  });

  it("preserves native inheritance and scopes explicit compound direction for descendants", () => {
    const props = { items: [], activeId: "", onNavigate: noop };
    const child = createElement(InvitationAcceptance, { contextKey: "host", invitation, timeZone: "UTC", onAccept: saved });
    const native = renderToStaticMarkup(createElement("section", { dir: "rtl" }, createElement(SettingsLayout, props, child)));
    expect(native).toMatch(/^<section dir="rtl">/);
    expect(native).not.toContain('dir="ltr"');
    const scoped = renderToStaticMarkup(createElement(LocaleProvider, { dir: "rtl" }, createElement(SettingsLayout, { ...props, dir: "ltr" }, child)));
    expect(scoped).toMatch(/dir="ltr" class="pk-settings-layout"/);
    expect(scoped).toMatch(/dir="ltr" class="pk-invitation-acceptance"/);
    const auto = renderToStaticMarkup(createElement(LocaleProvider, { dir: "rtl" }, createElement(SettingsLayout, { ...props, dir: "auto" }, child)));
    expect(auto).toMatch(/dir="auto" class="pk-settings-layout"/);
    expect(auto).toMatch(/<section class="pk-invitation-acceptance"/);
  });
});

describe("localized activity, notifications and persistent feedback", () => {
  it("translates activity state and retry copy while preserving events and formatting dates", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", messages: { activityTimeline: {
      label: "Aktivität", pending: "Ausstehend", failed: "Fehlgeschlagen", retryActor: actor => `Erneut für ${actor}`,
      errorHeading: "Laden fehlgeschlagen", retry: "Erneut laden", loading: "Wird geladen", empty: "Noch leer",
    } } }, createElement(Fragment, null,
      createElement(ActivityTimeline, { timeZone: "UTC", groups: [{ id: "day", label: "Host group", events: [
        { id: "one", actor: "Host actor", action: "Host action", timestamp: invitation.expiresAt, state: "pending" },
        { id: "two", actor: "Other actor", action: "Other action", timestamp: invitation.expiresAt, state: "error", onRetry: noop },
      ] }] }),
      createElement(ActivityTimeline, { timeZone: "UTC", groups: [], error: "Host error", onRetry: noop }),
      createElement(ActivityTimeline, { timeZone: "UTC", groups: [], loading: true }),
      createElement(ActivityTimeline, { timeZone: "UTC", groups: [] }),
      createElement(ActivityTimeline, { timeZone: "UTC", groups: [], label: "Explicit timeline", emptyMessage: "Host empty" }),
    )));
    for (const text of ["Ausstehend", "Fehlgeschlagen", "Laden fehlgeschlagen", "Erneut laden", "Wird geladen", "Noch leer", "Host group", "Host actor", "Host action", "Host error", "Host empty"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="Aktivität"');
    expect(html).toContain('aria-label="Explicit timeline"');
    expect(html).toContain('aria-label="Erneut für Other actor"');
    expect(html).toContain(new Intl.DateTimeFormat("de-DE", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" }).format(new Date(invitation.expiresAt)));
  });

  it("localizes audit filters and denied states while retaining explicit headings and reasons", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { dir: "rtl", messages: { auditViewer: {
      label: "Protokoll", administration: "Verwaltung", readOnly: "Nur lesen", filters: "Ereignisse filtern", search: "Ereignisse suchen",
      actor: "Person", eventType: "Typ", outcome: "Ergebnis", unavailable: "Kein Zugriff", refreshAccess: "Zugriff prüfen", export: "Exportieren",
    } } }, createElement(AuditViewer, {
      contextKey: "host", timeZone: "UTC", query: { search: "", actorId: null, kind: null, outcome: null, pageIndex: 0, pageSize: 10 },
      onQueryChange: noop, load: async () => ({ data: [], total: 0 }), denied: "Host policy", onRefreshContext: noop, onExport: saved,
      label: "Explicit audit", dir: "ltr",
    })));
    for (const text of ["Verwaltung", "Nur lesen", "Person", "Typ", "Ergebnis", "Kein Zugriff", "Host policy", "Explicit audit"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="Ereignisse filtern"');
    expect(html).toContain(">Zugriff prüfen</span>");
    expect(html).toContain('aria-label="Exportieren"');
    expect(html).not.toContain("Protokoll");
    expect(html).not.toContain('dir="rtl"');
  });

  it("provides complete notification names and keeps host actions, grouping and timestamps", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { dir: "rtl", messages: { notificationList: {
      read: "Gelesen", unread: "Ungelesen", select: title => `Auswählen: ${title}`,
      markReadFor: title => `Lesen: ${title}`, markUnreadFor: title => `Ungelesen setzen: ${title}`, actionFor: (action, title) => `${title} — ${action}`,
    } } }, createElement(NotificationList, {
      onSelectionChange: noop, onReadChange: noop, onAction: noop, groups: [{ id: "group", label: "Host group", items: [
        { id: "one", title: "Host unread", read: false, actions: [{ id: "open", label: "Host action" }], timestamp: invitation.expiresAt, timestampLabel: "Host time" },
        { id: "two", title: "Host read", read: true },
      ] }],
    })));
    for (const text of ["Gelesen", "Ungelesen", "Host group", "Host time", "Host action"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="Auswählen: Host unread"');
    expect(html).toContain('aria-label="Lesen: Host unread"');
    expect(html).toContain('aria-label="Ungelesen setzen: Host read"');
    expect(html).toContain('aria-label="Host unread — Host action"');
    expect(html).toMatch(/dir="rtl" class="pk-notification-list"/);
  });

  it("translates connection states independently of banner actions and explicit headings", () => {
    const dismissal = { onDismiss: async () => {}, onDismissed: noop, focusRef: createRef<HTMLElement>() };
    const html = renderToStaticMarkup(createElement(LocaleProvider, { messages: {
      connectionStatus: { offline: "Offline", reconnecting: "Verbinden", stale: "Veraltet", sessionExpiring: "Sitzung endet" },
      persistentBanner: { dismiss: "Hinweis schließen" },
    } }, createElement(Fragment, null,
      createElement(ConnectionStatus, { contextKey: "host", state: "offline", dismissal, children: "Host recovery" }),
      createElement(ConnectionStatus, { contextKey: "host", state: "reconnecting", children: "Host reconnecting" }),
      createElement(ConnectionStatus, { contextKey: "host", state: "stale", children: "Host stale" }),
      createElement(ConnectionStatus, { contextKey: "host", state: "session-expiring", children: "Host expiry" }),
      createElement(ConnectionStatus, { contextKey: "host", state: "offline", heading: "Explicit heading", dismissal, bannerLabels: { dismiss: "Local dismiss" }, children: "Host override" }),
      createElement(PersistentBanner, { contextKey: "host", heading: "Host heading", dismissal: { ...dismissal, label: "Explicit dismiss" }, children: "Host banner" }),
      createElement(PresenceIndicator, { state: "busy", label: "Host presence" }),
    )));
    for (const text of ["Offline", "Verbinden", "Veraltet", "Sitzung endet", "Host recovery", "Explicit heading", "Host heading", "Host banner", "Host presence"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="Hinweis schließen"');
    expect(html).toContain('aria-label="Local dismiss"');
    expect(html).toContain('aria-label="Explicit dismiss"');
  });

  it("formats unread counts and caps in the active locale with exact host alternatives", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "ar-EG", messages: { unreadIndicator: {
      count: (_count, formatted) => `${formatted} غير مقروءة`, capped: formatted => `+${formatted}`,
    } } }, createElement(Fragment, null,
      createElement(UnreadIndicator, { count: 1200 }),
      createElement(UnreadIndicator, { count: -1 }),
      createElement(UnreadIndicator, { count: 1, label: "Host exact alternative" }),
    )));
    expect(html).toContain("+٩٩");
    expect(html).toContain(`${new Intl.NumberFormat("ar-EG").format(1200)} غير مقروءة`);
    expect(html).toContain("٠ غير مقروءة");
    expect(html).toContain("Host exact alternative");
  });
});
