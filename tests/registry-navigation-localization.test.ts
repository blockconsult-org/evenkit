import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "@evenkit/ui";
import { OnboardingWizard } from "../registry/blocks/onboarding-wizard.js";
import { RecoveryPage } from "../registry/blocks/recovery-page.js";
import { NotificationCenter } from "../registry/blocks/notification-center.js";
import { NotificationPreferences } from "../registry/blocks/notification-preferences.js";

describe("localized copied application flows", () => {
  it("resolves wizard and recovery namespaces while preserving host content and local overrides", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { dir: "rtl", messages: {
      onboardingWizard: { title: "Einrichtung", continue: "Weiter", review: "Prüfen", progress: title => `Fortschritt: ${title}` },
      recoveryPage: { offlineTitle: "Offline", offlineDescription: "Verbindung wiederherstellen." },
    } }, createElement(Fragment, null,
      createElement(OnboardingWizard, { initialData: {}, title: "Host setup", steps: [{ id: "one", title: "Host step", render: () => "Host field", validate: () => [] }], onSubmit: async () => {}, renderReview: () => "Host review", labels: { continue: "Local continue" }, dir: "ltr" }),
      createElement(RecoveryPage, { kind: "offline", title: "Host recovery", action: "Host action", labels: { offlineDescription: "Local explanation" }, dir: "auto" }),
    )));
    for (const text of ["Fortschritt: Host setup", "Host step", "Host field", "Local continue", "Prüfen", "Host recovery", "Local explanation", "Host action"]) expect(html).toContain(text);
    expect(html).toContain('dir="ltr" class="pk-onboarding-wizard"');
    expect(html).toContain('dir="auto" class="pk-recovery-page"');
    expect(html).not.toContain("Verbindung wiederherstellen.");
  });

  it("formats notification counts and resolves policy action names without replacing host policy reasons", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: {
      notificationCenter: { title: "Mitteilungen", pageSummary: (_count, count, page, total) => `${count} Einträge · ${page}/${total}`, selectionSummary: count => `${count} ausgewählt`, selectPage: "Seite auswählen" },
      notificationPreferences: { title: "Einstellungen", required: "Erforderlich", idle: "Keine Änderungen", save: "Speichern", channelName: (category, channel) => `${channel} für ${category}` },
    } }, createElement(Fragment, null,
      createElement(NotificationCenter, { contextKey: "host", groups: [], page: 1234, pageCount: 2000, onOperation: async () => {}, onCommit: () => {}, onLoadPage: async page => ({ groups: [], page, pageCount: 2000 }), onPageLoaded: () => {} }),
      createElement(NotificationPreferences, { contextKey: "host", revision: 1, channels: [{ id: "email", label: "Host email" }], categories: [{ id: "security", label: "Host security", policies: { email: { required: "Host policy" } } }], value: { security: { email: true } }, onSave: async value => value }),
    )));
    for (const text of ["Mitteilungen", "0 Einträge · 1.234/2.000", "Seite auswählen", "Einstellungen", "Erforderlich", "Keine Änderungen", "Host email für Host security", "Host policy"]) expect(html).toContain(text);
    expect(html).toContain('dir="rtl" class="pk-notification-center"');
    expect(html).toContain('dir="rtl" class="pk-notification-preferences"');
  });
});
