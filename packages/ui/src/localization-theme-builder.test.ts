import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { themes } from "@evenkit/tokens";
import { LocaleProvider } from "./localization.js";
import { ThemeBuilder } from "./theme-builder.js";
import { inspectBrand } from "./theme-builder-model.js";

describe("localized theme builder", () => {
  it("merges scoped and instance labels while preserving supplied brand data", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "ar-EG", dir: "rtl", messages: {
      themeBuilder: { title: "بناء المظهر", name: "اسم العلامة", copyJson: "نسخ البيانات", defaultName: "علامة جديدة", defaultDescription: "ألوان وخطوط", paletteName: (_id, name) => `لوحة ${name}` },
      themeBuilderColors: { accent: "لون التمييز", bg: "خلفية الصفحة" },
    } }, createElement(Fragment, null,
      createElement(ThemeBuilder, { defaultValue: { ...themes.neutral, name: "Host brand" }, labels: { name: "Explicit name" }, colorLabels: { accent: "Explicit accent" }, dir: "ltr" }),
      createElement(ThemeBuilder),
    )));
    for (const value of ["بناء المظهر", "نسخ البيانات", "خلفية الصفحة", "Explicit name", "Explicit accent", "Host brand", "علامة جديدة", "ألوان وخطوط"]) expect(html.includes(value), value).toBe(true);
    expect(html).toContain(new Intl.NumberFormat("ar-EG", { style: "percent" }).format(0.6));
    expect(html).toContain('dir="ltr" class="pk-theme-builder"');
    expect(html).toContain('dir="rtl" class="pk-theme-builder"');
    expect(/dir="ltr"[^>]*class="pk-select"/.test(html)).toBe(true);
  });

  it("preserves native direction inheritance when there is no locale scope", () => {
    const html = renderToStaticMarkup(createElement("div", { dir: "rtl" }, createElement(ThemeBuilder)));
    expect(html).not.toContain('dir="ltr"');
    expect(html).toMatch(/^<div dir="rtl"><section class="pk-theme-builder"/);
  });

  it("exposes semantic contrast and schema diagnostics without parsing prose", () => {
    const brand = { ...themes.neutral, modes: { ...themes.neutral.modes, dark: { ...themes.neutral.modes.dark, accent: themes.neutral.modes.dark.bg } } };
    const contrast = inspectBrand(brand);
    expect(contrast.success).toBe(false);
    if (contrast.success) throw new Error("Expected invalid contrast.");
    expect(contrast.issues).toContainEqual(expect.objectContaining({ code: "contrast", mode: "dark", foreground: "accent", background: "bg", ratio: 1, minimum: 4.5, path: ["modes", "dark", "accent"] }));
    const invalid = inspectBrand({ ...themes.neutral, id: "Unsafe ID", name: "", description: "x".repeat(241), fontFamily: "Arial; color:red", radius: { sm: "-1px", md: "99px", lg: "4px" }, modes: { ...themes.neutral.modes, light: { ...themes.neutral.modes.light, accent: "#fff", overlay: "red" } }, unexpected: true });
    expect(invalid.success).toBe(false);
    if (invalid.success) throw new Error("Expected schema diagnostics.");
    for (const code of ["id", "minimum-length", "maximum-length", "font-family", "radius-format", "radius-range", "color", "overlay", "unknown-keys"]) expect(invalid.issues.some(issue => issue.code === code), code).toBe(true);
    const missing = inspectBrand({ ...themes.neutral, name: 1 });
    expect(missing.success).toBe(false);
    if (!missing.success) expect(missing.issues).toContainEqual(expect.objectContaining({ code: "invalid-type", expected: "string", path: ["name"] }));
  });
});
