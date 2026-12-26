import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LoginPage } from "./auth-login-page.js";
import { SignupPage } from "./auth-signup-page.js";
import { PasswordResetPage } from "./auth-password-reset-page.js";
import { NewPasswordPage } from "./auth-new-password-page.js";
import { LocaleProvider } from "./localization.js";

describe("authentication localization", () => {
  it("translates form names, fields, actions and recovery states while preserving host content", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: { auth: {
      loginTitle: "Anmelden", loginForm: "Anmeldung", loginSubmit: "Einloggen", email: "E-Mail-Adresse", password: "Passwort", confirmPassword: "Passwort bestätigen",
      signupTitle: "Konto erstellen", signupSubmit: "Registrieren", resetSubmit: "Anleitung senden", expiredRecovery: "Dieser Link ist abgelaufen.",
      newPasswordSubmit: "Passwort ändern", showConfirmPassword: "Bestätigung anzeigen",
    } } }, createElement(Fragment, null,
      createElement(LoginPage, { onSubmit: async () => ({ status: "success" as const }), title: "Host title", description: "Host description", labels: { loginSubmit: "Local submit" }, dir: "ltr" }),
      createElement(SignupPage, { onSubmit: async () => ({ status: "success" as const, message: "Host outcome" }) }),
      createElement(PasswordResetPage, { onSubmit: async () => ({ status: "success" as const }) }),
      createElement(NewPasswordPage, { onSubmit: async () => ({ status: "success" as const }), recoveryState: "expired" }),
    )));
    for (const text of ["Host title", "Host description", "Local submit", "Anmeldung", "E-Mail-Adresse", "Passwort bestätigen", "Registrieren", "Anleitung senden", "Dieser Link ist abgelaufen."]) expect(html).toContain(text);
    expect(html).toContain('aria-label="Bestätigung anzeigen"');
    expect(html).toMatch(/dir="ltr" class="pk-auth-layout"/);
    expect(html).toMatch(/dir="rtl" class="pk-auth-layout"/);
  });
  it("keeps native direction inherited without a configured scope", () => {
    const html = renderToStaticMarkup(createElement("div", { dir: "rtl" }, createElement(LoginPage, { onSubmit: async () => ({ status: "success" as const }) })));
    expect(html).toContain('<main class="pk-auth-layout"');
  });
});
