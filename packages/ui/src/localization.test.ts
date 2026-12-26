import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { useDirection as useBaseDirection } from "@base-ui/react/direction-provider";
import { useDirection as useRadixDirection } from "@radix-ui/react-direction";
import { describe, expect, it } from "vitest";
import { InlineEdit } from "./inline-edit.js";
import { LocaleDirectionProvider, LocaleProvider, defaultCommonLabels, useComponentLabels, useLocale, useLocaleDirection, useLocaleFormatters, type CommonLabels, type LocaleMessages } from "./localization.js";

function Probe({ overrides }: { overrides?: Partial<CommonLabels> }) {
  const { locale, dir } = useLocale();
  const labels = useComponentLabels("common", defaultCommonLabels, overrides);
  const base = useBaseDirection();
  const radix = useRadixDirection();
  return createElement("output", { lang: locale, dir, "data-base": base, "data-radix": radix }, `${labels.required}|${labels.optional}`);
}

describe("locale scope", () => {
  it("preserves native DOM direction until a scope is configured", () => {
    function NativeProbe() { return createElement("span", { dir: useLocaleDirection() }, "Native"); }
    const html = renderToStaticMarkup(createElement(Fragment, null,
      createElement(LocaleDirectionProvider, null, createElement(NativeProbe)),
      createElement(LocaleDirectionProvider, { dir: "rtl" }, createElement(NativeProbe)),
      createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: { common: { required: "Pflicht" } } },
        createElement(LocaleDirectionProvider, { dir: "ltr" }, createElement(Probe))),
    ));
    expect(html).toContain("<span>Native</span>");
    expect(html).toContain('<span dir="rtl">Native</span>');
    expect(html).toContain('lang="de-DE" dir="ltr" data-base="ltr" data-radix="ltr">Pflicht|Optional');
    const automatic = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl" },
      createElement(LocaleDirectionProvider, { dir: "auto" }, createElement(NativeProbe), createElement(Probe))));
    expect(automatic).toContain("<span>Native</span>");
    expect(automatic).toContain('lang="de-DE" dir="rtl" data-base="rtl" data-radix="rtl"');
  });

  it("allows legacy locale defaults only outside a configured scope", () => {
    function LegacyProbe() { return createElement("span", { lang: useLocale("en-GB").locale }); }
    expect(renderToStaticMarkup(createElement(LegacyProbe))).toBe('<span lang="en-GB"></span>');
    expect(renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE" }, createElement(LegacyProbe)))).toBe('<span lang="de-DE"></span>');
  });

  it("isolates nested and sibling scopes during server rendering", () => {
    const messages = Object.freeze({ common: Object.freeze({ required: "Pflicht", optional: "Optional DE" }) });
    const html = renderToStaticMarkup(createElement(Fragment, null,
      createElement(LocaleProvider, { locale: "de-de", dir: "rtl", messages },
        createElement(Probe),
        createElement(LocaleProvider, { locale: "fr", messages: { common: { optional: "Facultatif" } } }, createElement(Probe)),
        createElement(Probe, { overrides: { required: "Local" } })),
      createElement(Probe)));
    expect(html).toContain('lang="de-DE" dir="rtl" data-base="rtl" data-radix="rtl">Pflicht|Optional DE');
    expect(html).toContain('lang="fr" dir="rtl" data-base="rtl" data-radix="rtl">Pflicht|Facultatif');
    expect(html).toContain('>Local|Optional DE');
    expect(html).toContain('lang="en-US" dir="ltr" data-base="ltr" data-radix="ltr">Required|Optional');
    expect(messages.common).toEqual({ required: "Pflicht", optional: "Optional DE" });
  });

  it("ignores undefined dictionary and instance keys without erasing fallbacks", () => {
    const inner: LocaleMessages = { common: {} };
    const overrides: Partial<CommonLabels> = {};
    // Exercise plain JavaScript callers, where optional properties can be present with undefined.
    Object.defineProperty(inner.common, "required", { value: undefined, enumerable: true });
    Object.defineProperty(overrides, "optional", { value: undefined, enumerable: true });
    const html = renderToStaticMarkup(createElement(LocaleProvider, { messages: { common: { required: "Pflicht" } } },
      createElement(LocaleProvider, { messages: inner }, createElement(Probe, { overrides }))));
    expect(html).toContain(">Pflicht|Optional</output>");
  });

  it("keeps locale and direction independent and rejects invalid locale configuration", () => {
    expect(renderToStaticMarkup(createElement(LocaleProvider, { locale: "ar" }, createElement(Probe)))).toContain('lang="ar" dir="ltr"');
    expect(() => renderToStaticMarkup(createElement(LocaleProvider, { locale: "en_US" }, createElement(Probe)))).toThrow(RangeError);
    expect(() => renderToStaticMarkup(createElement(LocaleProvider, { locale: "" }, createElement(Probe)))).toThrow(RangeError);
  });

  it("uses parameterized provider labels while preserving existing per-instance string overrides", () => {
    const props = { label: "Projekt", value: "Workshop", revision: 1, contextKey: "one", onSave: () => ({ status: "saved" as const, value: "Workshop", revision: 2 }), onCommit: () => undefined };
    const html = renderToStaticMarkup(createElement(LocaleProvider, { messages: { inlineEdit: { editLabel: label => `${label} bearbeiten`, edit: "Bearbeiten" } } },
      createElement(InlineEdit, props), createElement(InlineEdit, { ...props, labels: { editLabel: "Eigenes Etikett", edit: "Ändern" } })));
    expect(html).toContain('aria-label="Projekt bearbeiten"');
    expect(html).toContain('aria-label="Eigenes Etikett"');
    expect(html).toContain(">Ändern</span>");
  });

  it("binds pure formatters to the scope while keeping explicit locale and timezone rules", () => {
    function FormattingProbe() {
      const formatters = useLocaleFormatters();
      expect(formatters.formatNumber(1234.5)).toBe("1.234,5");
      expect(formatters.formatNumber(1234.5, { locale: "en-US" })).toBe("1,234.5");
      expect(formatters.formatDateOnly("2026-10-25", { dateStyle: "long" })).toBe("25. Oktober 2026");
      expect(formatters.formatTimestamp("2026-10-25T00:30:00Z", { locale: "en-GB", timeZone: "Europe/Vienna", timeStyle: "short" })).toBe("02:30");
      expect(() => formatters.formatTimestamp("2026-10-25T00:30:00Z", { timeZone: "" })).toThrow("display timezone");
      return null;
    }
    renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE" }, createElement(FormattingProbe)));
  });
});
