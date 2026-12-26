import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "./localization.js";
import { LogoStrip, PricingComparison, TeamSection, Testimonials } from "./website-content.js";
import { ImageGallery, ResourceIndex } from "./website-resource-index.js";

describe("website localization", () => {
  it("translates maintained pricing copy while preserving prices, feature content and instance actions", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { dir: "rtl", messages: { pricingComparison: { included: "Enthalten", notIncluded: "Nicht enthalten", monthly: "Monatlich", choose: name => `${name} wählen` } } },
      createElement(PricingComparison, { title: "Host pricing", dir: "ltr", plans: [{ id: "team", name: "Team", description: "Host description", monthly: "Host €24", yearly: "Host €240", features: { one: true, two: false, three: "Host allowance" } }], features: [{ id: "one", label: "Host feature" }, { id: "two", label: "Other feature" }, { id: "three", label: "Allowance" }], onChoose: async () => undefined, labels: { choose: name => `Local ${name}` } })));
    expect(html).toContain('dir="ltr"');
    expect(html).toContain("Monatlich");
    expect(html).toContain("Enthalten");
    expect(html).toContain("Nicht enthalten");
    expect(html).toContain("Host €24");
    expect(html).toContain("Host allowance");
    expect(html).toContain("Local Team");
    expect(html).toContain("Yearly");
  });

  it("uses complete resource count and action messages while preserving content fields", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", messages: { resourceIndex: {
      count: count => `Ergebnisse: ${count}`, metadata: (category, kind) => `${kind} aus ${category}`, readLabel: title => `${title} lesen`, read: () => "Öffnen", page: (page, total) => `${page} von ${total} Seiten`,
    } } }, createElement(ResourceIndex, { title: "Host resources", pageSize: 1, resources: [
      { id: "one", title: "Host article", description: "Host excerpt", category: "Guides", kind: "resource", href: "/article" },
      { id: "two", title: "Second article", description: "Second excerpt", category: "Stories", kind: "case-study" },
    ] })));
    expect(html).toContain("Ergebnisse: 2");
    expect(html).toContain("resource aus Guides");
    expect(html).toContain('aria-label="Host article lesen"');
    expect(html).toContain("Öffnen");
    expect(html).toContain("1 von 2 Seiten");
    expect(html).toContain("Host excerpt");
  });

  it("omits unavailable filter and billing actions for empty data", () => {
    const html = renderToStaticMarkup(createElement(Fragment, null,
      createElement(ResourceIndex, { title: "Library", resources: [], labels: { count: n => `${n} Beiträge` } }),
      createElement(PricingComparison, { title: "Plans", plans: [], features: [], onChoose: async () => undefined, labels: { empty: "Keine Angebote" } })));
    expect(html).toContain("0 Beiträge");
    expect(html).toContain("Keine Angebote");
    expect(html).not.toContain("<input");
    expect(html).not.toContain("<button");
  });

  it("preserves native direction for content-only sections without a provider", () => {
    const html = renderToStaticMarkup(createElement("section", { dir: "rtl" }, createElement(Fragment, null,
      createElement(LogoStrip, { label: "Host organizations", logos: [{ id: "one", name: "Host company" }] }),
      createElement(TeamSection, { title: "Host team", description: "Host description", members: [{ id: "one", name: "Maya", role: "Host role" }] }),
      createElement(Testimonials, { title: "Host feedback", items: [{ id: "one", quote: "Host quotation", name: "Sam" }] }),
      createElement(ImageGallery, { title: "Gallery", images: [], labels: { empty: "Local empty" } }))));
    expect(html).not.toContain('dir="ltr"');
    expect(html).toContain("Host quotation");
    expect(html).toContain("Host role");
    expect(html).toContain("Local empty");
  });
});
