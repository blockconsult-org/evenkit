import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Avatar, AvatarGroup, Tag } from "./foundations.js";
import { LocaleProvider } from "./localization.js";

function renderedInitials(name: string) {
  return renderToStaticMarkup(createElement(Avatar, { name })).match(/class="pk-avatar-initials"[^>]*>(.*?)<\/span>/u)?.[1];
}

describe("Avatar initials", () => {
  it("preserves accents in canonically equivalent names", () => {
    expect(renderedInitials("Åsa Östholm")).toBe("ÅÖ");
    expect(renderedInitials("A\u030asa O\u0308stholm")).toBe("ÅÖ");
    expect(renderedInitials("E\u0301lodie Noe\u0308l")).toBe("ÉN");
  });

  it("keeps joined emoji and their modifiers intact", () => {
    expect(renderedInitials("👩🏽‍💻 Team")).toBe("👩🏽‍💻T");
    expect(renderedInitials("  🇦🇹  ")).toBe("🇦🇹");
    expect(renderedInitials("   ")).toBe("?");
  });
});

describe("foundation interface messages", () => {
  it("translates complete tag removal names with explicit overrides first", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { messages: { tag: { remove: name => name === null ? "Schlagwort entfernen" : `${name} entfernen` } } },
      createElement(Tag, { onRemove: () => undefined }, "Host label"),
      createElement(Tag, { onRemove: () => undefined }, createElement("strong", null, "Host rich label")),
      createElement(Tag, { onRemove: () => undefined, labels: { remove: name => `Local ${name}` } }, "Host override"),
      createElement(Tag, { onRemove: () => undefined, removeLabel: "Explicit remove", labels: { remove: () => "Unused override" } }, "Host explicit")));
    expect(html).toContain('aria-label="Host label entfernen"');
    expect(html).toContain('aria-label="Schlagwort entfernen"');
    expect(html).toContain('aria-label="Local Host override"');
    expect(html).toContain('aria-label="Explicit remove"');
    expect(html).toContain("Host rich label");
    expect(html).not.toContain("Unused override");
  });

  it("formats overflow counts using the scope and gives callbacks unchanged hidden names", () => {
    const avatars = Array.from({ length: 13 }, (_, index) => ({ name: `Host ${index}` }));
    const arabic = renderToStaticMarkup(createElement(LocaleProvider, { locale: "ar-EG" }, createElement(AvatarGroup, { avatars, label: "Host team", max: 1 })));
    expect(arabic).toContain('aria-label="١٢ more: Host 1, Host 2');
    expect(arabic).toContain(">+١٢</span>");
    const translated = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", messages: { avatarGroup: {
      overflowLabel: (count, names, locale) => `${new Intl.NumberFormat(locale).format(count)} weitere: ${names.join(" / ")}`,
      overflowText: () => "Provider count",
    } } }, createElement(AvatarGroup, { avatars: avatars.slice(0, 3), label: "Host team", max: 1, labels: { overflowText: (count, locale) => `Local ${new Intl.NumberFormat(locale).format(count)}` } })));
    expect(translated).toContain('aria-label="2 weitere: Host 1 / Host 2"');
    expect(translated).toContain(">Local 2</span>");
    expect(translated).toContain('aria-label="Host team"');
    expect(translated).not.toContain("Provider count");
  });

  it("retains English defaults and omits overflow when every avatar is visible", () => {
    const html = renderToStaticMarkup(createElement("div", null,
      createElement(Tag, { onRemove: () => undefined }, "Host label"),
      createElement(Tag, { onRemove: () => undefined }, createElement("strong", null, "Host rich label")),
      createElement(AvatarGroup, { avatars: [{ name: "First" }, { name: "Second" }, { name: "Third" }], max: 1, label: "Host team" })));
    expect(html).toContain('aria-label="Remove Host label"');
    expect(html).toContain('aria-label="Remove tag"');
    expect(html).toContain('aria-label="2 more: Second, Third"');
    expect(html).toContain(">+2</span>");
    expect(renderToStaticMarkup(createElement(AvatarGroup, { avatars: [{ name: "Only" }], label: "Host team" }))).not.toContain("pk-avatar-overflow");
  });
});
