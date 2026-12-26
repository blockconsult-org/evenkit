import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "@evenkit/ui";
import { AppearanceSettings, ProfileSettings } from "../registry/blocks/account-settings.js";
import { AvatarUpload } from "../registry/blocks/avatar-upload.js";
import { DocumentLibraryBlock } from "../registry/blocks/document-library.js";
import { RoleSettings } from "../registry/blocks/role-settings.js";
import { TeamAdministration } from "../registry/blocks/team-administration.js";

const noop = () => {};
const saved = async () => ({ status: "success" as const });

describe("localized copied registry blocks", () => {
  it("registers profile and appearance namespaces while preserving host values and overrides", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { dir: "rtl", messages: {
      profileSettingsBlock: { label: "Profil", heading: "Ihr Profil", name: "Name", email: "E-Mail", clean: "Gespeichert", save: "Profil speichern" },
      appearanceSettingsBlock: { heading: "Darstellung", description: "Lokale Einstellungen", system: "Gerät folgen" }, appearancePreferences: { colorMode: "Farbmodus" },
    } }, createElement(Fragment, null,
      createElement(ProfileSettings, { profile: { id: "host", name: "Host name", email: "host@example.com" }, onSave: async profile => profile, labels: { save: "Local save" }, dir: "ltr" }),
      createElement(AppearanceSettings, { storageKey: "test", preferenceLabels: { colorMode: "Local mode" } }),
    )));
    for (const text of ["Ihr Profil", "Gespeichert", "Local save", "Darstellung", "Lokale Einstellungen", "Gerät folgen", "Local mode", "Host name", "host@example.com"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="Profil"');
    expect(html).toMatch(/dir="ltr" class="pk-profile-settings"/);
    expect(html).not.toContain("Profil speichern");
  });

  it("keeps role-editor label overrides independent of block navigation and page labels", () => {
    const role = createElement(RoleSettings, { contextKey: "host", roles: [{ id: "role", revision: "1", label: "Host role", capabilityIds: [] }], roleId: "role", onRoleChange: noop, capabilities: [], onSave: saved,
      labels: { search: "Local editor search" }, blockLabels: { heading: "Local role heading" } });
    const html = renderToStaticMarkup(createElement(LocaleProvider, { messages: {
      teamAdministrationBlock: { members: "Mitglieder", roles: "Rollen", audit: "Protokoll", navigation: "Team verwalten", description: "Teamübersicht" },
      roleSettingsBlock: { heading: "Provider role heading", selector: "Rolle auswählen", empty: "Keine Rolle" },
    } }, createElement(TeamAdministration, {
      teamName: "Host team", section: "roles", onSectionChange: noop, roles: role, audit: "Host audit",
      members: { contextKey: "host", teamName: "Host team", roles: [], invitations: [], timeZone: "UTC", loadMembers: async () => ({ data: [], total: 0 }) },
    })));
    for (const text of ["Host team", "Mitglieder", "Rollen", "Protokoll", "Teamübersicht", "Local role heading", "Rolle auswählen", "Local editor search", "Host role"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="Team verwalten"');
    expect(html).not.toContain("Provider role heading");
  });

  it("localizes avatar kind-specific names and file sizes without changing asset data", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: { avatarUploadBlock: {
      label: name => `Bild für ${name}`, heading: kind => kind === "logo" ? "Firmenlogo" : "Profilbild", choose: () => "Bild wählen", replace: () => "Bild ersetzen",
      initials: name => `Initialen für ${name}`, caption: () => "Gespeichertes Bild", expired: "Vorschau abgelaufen", hint: size => `Bis ${size}`, save: () => "Bild speichern", clean: "Keine Änderungen",
    } } }, createElement(AvatarUpload, { ownerId: "host", name: "Host name", kind: "logo", value: { id: "asset", name: "host.png", mimeType: "image/png", previewState: "expired" }, maxBytes: 1536, onSave: async () => null })));
    for (const text of ["Firmenlogo", "Bild ersetzen", "Gespeichertes Bild", "Vorschau abgelaufen", "Bis 1,5 KiB", "Bild speichern", "Keine Änderungen", "Host name"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="Bild für Host name"');
    expect(html).toContain('aria-label="Initialen für Host name"');
    expect(html).toMatch(/^<div dir="rtl"/);
  });

  it("localizes document upload limits and block controls while honoring native auto direction", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "ar-EG", dir: "rtl", messages: { documentLibraryBlock: {
      refresh: "تحديث المستندات", add: "إضافة ملفات", uploadLimit: (count, size) => `${count} ملفات، ${size}`, uploadLabel: "رفع الملفات", uploadHint: "اختر ملفات المشروع",
    } } }, createElement(DocumentLibraryBlock, { scopeKey: "host", load: async () => ({ data: [], total: 0 }), upload: async () => ({}), dir: "auto" })));
    for (const text of ["إضافة ملفات", "٨ ملفات، ٥ MiB", "رفع الملفات", "اختر ملفات المشروع"]) expect(html).toContain(text);
    expect(html).toContain('aria-label="تحديث المستندات"');
    expect(html).toMatch(/^<div dir="auto" class="pk-document-block"/);
  });
});
