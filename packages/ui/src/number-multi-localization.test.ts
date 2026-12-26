import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "./localization.js";
import { CurrencyField, NumberField, numberValidationIssue, parseLocaleNumber, parseLocaleNumberDetailed } from "./number-field.js";
import { MultiSelect, TokenInput } from "./multi-value.js";

describe("number and multi-value localization", () => {
  it("exposes semantic diagnostics while preserving the original parser result shape", () => {
    const detailed = parseLocaleNumberDetailed("1,25", "de-DE", { step: 0.5 });
    expect(detailed).toEqual({ status: "invalid", issue: { code: "step", step: 0.5, origin: 0 }, message: "Use increments of 0.5 from 0." });
    expect(parseLocaleNumber("1,25", "de-DE", { step: 0.5 })).toEqual({ status: "invalid", message: "Use increments of 0.5 from 0." });
    expect(numberValidationIssue(2, { min: 3 })).toEqual({ code: "min", min: 3 });
    expect(parseLocaleNumberDetailed("1.23", "de-DE")).toMatchObject({ status: "invalid", issue: { code: "grouping" } });
  });

  it("inherits numeric formatting and labels while retaining explicit field overrides", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: { numberField: { increase: "Erhöhen" } } },
      createElement(CurrencyField, { label: "Budget", currency: "EUR", defaultValue: 1234.5 }),
      createElement(NumberField, { label: "Quantity", defaultValue: 1234.5, locale: "en-US", dir: "ltr", increaseLabel: "Local increase" })));
    expect(html).toContain('value="1.234,50"');
    expect(html).toContain('value="1,234.5"');
    expect(html).toContain('aria-label="Erhöhen"');
    expect(html).toContain('aria-label="Local increase"');
    expect(html).toContain('aria-label="Decrease value"');
    expect(html).toContain('class="pk-number-field" dir="rtl"');
    expect(html).toContain('class="pk-number-field" dir="ltr"');
  });

  it("uses whole token-count messages and leaves host value labels and overrides intact", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", messages: { multiValue: {
      selectedCount: count => `${count} ausgewählt`, addedCount: (count, maximum) => `${count} von ${maximum} Einträgen`, remove: value => `${value} entfernen`,
    } } },
    createElement(TokenInput, { label: "Tags", defaultValue: ["Host tag"], maxTokens: 3 }),
    createElement(MultiSelect, { label: "Teams", defaultValue: ["one"], options: [{ value: "one", label: "Host team" }], removeLabel: value => `Local ${value}` })));
    expect(html).toContain('>1 von 3 Einträgen</span>');
    expect(html).toContain('>1 ausgewählt</span>');
    expect(html).toContain('aria-label="Host tag entfernen"');
    expect(html).toContain('aria-label="Local Host team"');
    expect(html).toContain('aria-label="Clear all tokens"');
  });
});
