import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "./localization.js";
import { NavbarBrand } from "./navbar-parts.js";
import { StepIndicator } from "./step-indicator.js";
import { AdminShell } from "./admin-shell.js";

describe("localized navigation compositions", () => {
  it("translates step states and numeric markers while retaining host names and explicit overrides", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "ar-u-nu-arab", dir: "rtl", messages: { stepIndicator: {
      label: "التقدم", complete: "مكتمل", current: "الخطوة الحالية", upcoming: "قادم",
    } } }, createElement(Fragment, null,
      createElement(StepIndicator, { steps: [{ id: "first", label: "Host first", status: "complete" }, { id: "second", label: "Host second" }], currentStep: "second", labels: { complete: "Local completion" } }),
      createElement(NavbarBrand, { href: "/", dir: "ltr", description: "Host description" }, "Host brand"),
    )));
    for (const text of ["التقدم", "الخطوة الحالية", "Local completion", "Host first", "Host second", "Host description", "Host brand", "٢"]) expect(html).toContain(text);
    expect(html).toContain('dir="ltr" class="pk-navbar-brand-link"');
    expect(html).toContain('dir="rtl" class="pk-step-indicator"');
  });

  it("inherits shell messages and number formatting while respecting its explicit native direction and names", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "ar-u-nu-arab", dir: "rtl", messages: { adminShell: {
      navigation: "التنقل", resizeSidebar: "تغيير العرض", expanded: "موسّع", minimiseSidebar: "تصغير",
    } } }, createElement(AdminShell, {
      brand: "Host brand", header: "Host header", children: "Host content", navLabel: "Host navigation", dir: "ltr",
      labels: { minimiseSidebar: "Instance collapse" },
      navigation: [{ label: "Host group", expanded: true, onExpandedChange: () => {}, items: [{ id: "one", label: "Host item", href: "/" }] }],
    })));
    for (const text of ["تغيير العرض", "موسّع", "Instance collapse", "Host navigation", "Host group", "Host item", "Host content", "١"]) expect(html).toContain(text);
    expect(html).toContain('class="pk-admin-shell" dir="ltr"');
    expect(html).not.toContain('aria-label="التنقل"');
    expect(html).not.toContain('dir="rtl"');
  });
});
