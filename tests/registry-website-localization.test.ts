import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "@evenkit/ui";
import { ContactForm } from "../registry/blocks/website/contact-form.js";
import { NewsletterForm } from "../registry/blocks/website/newsletter-form.js";
import { ArticleLayout } from "../registry/blocks/website/article-layout.js";
import { websiteFormDiagnostic, websiteFormOverrides } from "../registry/blocks/website/form-types.js";

describe("website block localization", () => {
  it("preserves provider fallbacks, instance overrides, host copy and explicit direction", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { dir: "rtl", messages: {
      websiteContactForm: { email: "E-Mail", organization: "Firma", submit: "Anfrage senden" },
      websiteNewsletterForm: { submit: "Anmelden" }, websiteArticle: { contents: "Auf dieser Seite" },
    } }, createElement(Fragment, null,
      createElement(ContactForm, { heading: "Host contact", dir: "ltr", messages: { email: "Legacy email", submit: "Legacy submit" }, labels: { submit: "Local submit" }, onSubmit: async () => undefined }),
      createElement(NewsletterForm, { heading: "Host newsletter", onSubmit: async () => undefined }),
      createElement(ArticleLayout, { title: "Host article", contentsLabel: "Host contents", sections: [{ id: "one", title: "Host section", content: "Host body" }] }))));
    expect(html).toContain("Legacy email");
    expect(html).toContain("Local submit");
    expect(html).not.toContain("Legacy submit");
    expect(html).toContain("Firma");
    expect(html).toContain("Anmelden");
    expect(html).toContain('aria-label="Host contents"');
    expect(html).toContain("Host body");
    expect(html).toContain('dir="ltr" class="pk-website-form pk-website-contact"');
    expect(html).toContain('dir="rtl" class="pk-website-form pk-website-newsletter"');
  });

  it("keeps native host direction without a configured provider", () => {
    const html = renderToStaticMarkup(createElement("section", { dir: "rtl" },
      createElement(NewsletterForm, { heading: "Host newsletter", onSubmit: async () => undefined }),
      createElement(ArticleLayout, { title: "Host article", sections: [{ id: "one", title: "Section", content: "Content" }] })));
    expect(html).not.toContain('dir="ltr"');
    expect(html).toContain('aria-label="On this page"');
    expect(html).toContain("Subscribe");
  });

  it("ignores undefined aliases and preserves nonempty diagnostic fallbacks", () => {
    expect(websiteFormOverrides<{ submit: string | undefined }>({ submit: "Legacy" }, { submit: undefined })).toEqual({ submit: "Legacy" });
    expect(websiteFormOverrides({ submit: "Legacy" }, { submit: "Local" })).toEqual({ submit: "Local" });
    expect(websiteFormDiagnostic(" \n\t", "Fallback")).toBe("Fallback");
    expect(websiteFormDiagnostic("Host consent message", "Fallback")).toBe("Host consent message");
  });
});
