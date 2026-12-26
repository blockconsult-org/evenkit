import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentLibrary, type DocumentLibraryProps } from "./document-library.js";
import { FilePreview, mediaFileTypeLabel } from "./media-preview.js";
import { FileRow } from "./data-workflows.js";
import { LocaleProvider } from "./localization.js";

const library: DocumentLibraryProps = {
  entries: [], total: 0, query: { search: "", sort: { id: "name", direction: "asc" }, pageIndex: 0, pageSize: 6, folderId: null, kind: "all" },
  onQueryChange: () => undefined, path: [], onNavigate: () => undefined, view: "grid", onViewChange: () => undefined,
  selection: { selectedIds: [], onSelectionChange: () => undefined }, onPreview: () => undefined,
};

describe("localized document interfaces", () => {
  it("keeps pure metadata labels deterministic and native direction inherited without a provider", () => {
    expect(mediaFileTypeLabel("IMAGE/PNG; encoding=binary")).toBe("PNG image");
    const html = renderToStaticMarkup(createElement("section", { dir: "rtl" }, createElement(FileRow, { name: "Host file" }),
      createElement(FilePreview, { file: { id: "one", name: "Host title", mimeType: "application/pdf" } })));
    expect(html).toContain("Preview not supported");
    expect(html).not.toContain('dir="ltr"');
  });

  it("translates whole library counts and empty recovery while preserving explicit root and host errors", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", messages: {
      documentLibrary: { root: "Dokumente", empty: "Leerer Ordner", library: "Dateibibliothek", status: (total, selected, locale) => `${total.toLocaleString(locale)} gesamt / ${selected.toLocaleString(locale)} ausgewählt`, failed: "Laden fehlgeschlagen" },
    } }, createElement(DocumentLibrary, { ...library, rootLabel: "Owned folder", total: 1234 }),
    createElement(DocumentLibrary, { ...library, error: "Host permission explanation." })));
    expect(html).toContain("Owned folder");
    expect(html).toContain("Leerer Ordner");
    expect(html).toContain("1.234 gesamt / 0 ausgewählt");
    expect(html).toContain("Laden fehlgeschlagen");
    expect(html).toContain("Host permission explanation.");
    expect(html).toContain('aria-label="Dateibibliothek"');
  });
});
