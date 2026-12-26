import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Spinner } from "./feedback.js";
import { AccountMenu } from "./overlays.js";
import { Breadcrumbs, Navbar, Pagination } from "./navigation.js";
import { LocaleProvider } from "./localization.js";

describe("localized feedback and navigation", () => {
  it("preserves native DOM direction inheritance without a configured provider", () => {
    const html = renderToStaticMarkup(createElement("section", { dir: "rtl" },
      createElement(Breadcrumbs, { items: [{ id: "one", label: "Start" }] }),
      createElement(Pagination, { page: 1, pageCount: 3, onPageChange: () => undefined }),
      createElement(Navbar, { brand: "Brand", items: [] })));
    expect(html).not.toContain('dir="ltr"');
  });
  it("keeps instance and aria labels above provider defaults, with sibling English fallback", () => {
    const html = renderToStaticMarkup(createElement(Fragment, null,
      createElement(LocaleProvider, { locale: "de-DE", messages: { feedback: { loading: "Wird geladen" }, accountMenu: { trigger: name => `Konto von ${name}` } } },
        createElement(Spinner), createElement(Spinner, { label: "Local progress" }),
        createElement(Spinner, { label: "Unused label", "aria-label": "Explicit progress" }),
        createElement(Spinner, { "aria-hidden": true }),
        createElement(AccountMenu, { name: "Maya", links: [] }),
        createElement(AccountMenu, { name: "Sam", links: [], labels: { trigger: "Local account" } })),
      createElement(Spinner)));
    expect(html).toContain('aria-label="Wird geladen"');
    expect(html).toContain('aria-label="Local progress"');
    expect(html).toContain('aria-label="Explicit progress"');
    expect(html).not.toContain("Unused label");
    expect(html).toContain('aria-label="Konto von Maya"');
    expect(html).toContain('aria-label="Local account"');
    expect(html).toContain('aria-label="Loading"');
    expect(html).toMatch(/aria-hidden="true"\s*><\/span>/);
  });

  it("formats page values within the locale scope and preserves legacy page/status overrides", () => {
    const props = { page: 1234, pageCount: 1235, onPageChange: () => undefined };
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: {
      pagination: { label: "Seitennavigation", pageLabel: (page, locale) => `Seite ${new Intl.NumberFormat(locale).format(page)}`, status: (page, count, locale) => `${new Intl.NumberFormat(locale).format(page)} von ${new Intl.NumberFormat(locale).format(count)}` },
      breadcrumbs: { label: "Brotkrumen" }, navbar: { menuLabel: "Menü öffnen" },
    } },
    createElement(Pagination, props),
    createElement(Pagination, { ...props, dir: "ltr", label: "Custom pages", pageLabel: page => `Record page ${page}`, statusText: "Custom status", nextLabel: "Continue" }),
    createElement(Breadcrumbs, { items: [{ id: "one", label: "Start" }] }),
    createElement(Navbar, { brand: "Brand", items: [], menuLabel: "Local menu" })));
    expect(html).toContain('aria-label="Seitennavigation" dir="rtl"');
    expect(html).toContain('aria-label="Seite 1.234"');
    expect(html).toContain('>1.234 von 1.235</span>');
    expect(html).toContain('>1.234</span>');
    expect(html).toContain('aria-label="Custom pages" dir="ltr"');
    expect(html).toContain('aria-label="Record page 1234"');
    expect(html).toContain('>Custom status</span>');
    expect(html).toContain('aria-label="Continue"');
    expect(html).toContain('aria-label="Brotkrumen" dir="rtl"');
    expect(html).toContain('aria-label="Local menu"');
  });
});
