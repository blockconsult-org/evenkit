import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "./localization.js";
import { SearchResults, type SearchResultsProps } from "./search-results.js";
import { ProductOnboarding } from "./product-onboarding.js";
import { SupportContact } from "./help-center.js";

const search: SearchResultsProps = { query: "", items: [], total: 1234, page: 1, pageSize: 10, onQueryChange: () => undefined, onPageChange: () => undefined, onSelect: () => undefined };
describe("localized help composition contracts", () => {
  it("preserves native direction and English defaults without a configured provider", () => {
    const html = renderToStaticMarkup(createElement("section", { dir: "rtl" }, createElement(SearchResults, search), createElement(SupportContact, { onSend: async () => ({ reference: "host" }) })));
    expect(html).not.toContain('dir="ltr"');
    expect(html).toContain("1,234 results");
    expect(html).toContain("Send request");
  });
  it("resolves whole counts and instance title overrides while leaving content to the host", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", messages: {
      searchResults: { count: (total, locale) => `${total.toLocaleString(locale)} Treffer` }, productOnboarding: { title: "Einrichtung", progress: (done, total) => `${done}/${total} erledigt` }, supportContact: { send: "Senden" },
    } }, createElement(SearchResults, search), createElement(ProductOnboarding, { contextKey: "test", items: [{ id: "one", title: "Host task", actionLabel: "Host action" }], labels: { title: "Explicit heading" }, onAction: async () => false }),
    createElement(SupportContact, { labels: { send: "Explicit send" }, onSend: async () => ({ reference: "host" }) })));
    expect(html).toContain("1.234 Treffer");
    expect(html).toContain("0/1 erledigt");
    expect(html).toContain("Explicit heading");
    expect(html).toContain("Explicit send");
    expect(html).toContain("Host task");
  });
});
