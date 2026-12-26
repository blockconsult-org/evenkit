import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "./localization.js";
import { documentRichTextIssues, documentRichTextWarnings, DocumentResponseError } from "./document-editor-model.js";
import { FolderPicker, TreeValidationError, TreeView, validateTreeNodes, type TreeNode } from "./tree-view.js";
import { DocumentEditor } from "./document-editor.js";
import { DocumentWorkspace } from "./document-workspace.js";

const nodes: readonly TreeNode[] = [{ id: "host-folder", label: "Host folder", kind: "folder", children: [
  { id: "host-one", label: "Host document one", kind: "document" }, { id: "host-two", label: "Host document two", kind: "document" },
] }];
const noop = () => {};

describe("localized document model and folder controls", () => {
  it("exposes semantic unsupported features while preserving the English compatibility helper", () => {
    const source = '![Alt](logo.png)\n\n<div>Text</div>\n\n[link][ref]\n\n[ref]: /docs\n\n[Link](/docs "Title")\n\n- [x] Task';
    expect(documentRichTextIssues(source)).toEqual(["images", "html", "reference-links", "link-titles", "extended-markdown"]);
    expect(documentRichTextWarnings(source)).toEqual(["images", "HTML", "reference links", "link titles", "extended Markdown"]);
    expect(new DocumentResponseError("save")).toMatchObject({ code: "invalid-response", operation: "save", message: "The save response did not contain Markdown text." });
  });

  it("exposes tree validation reasons independently of fallback English messages", () => {
    try { validateTreeNodes([nodes[0]!, nodes[0]!]); throw new Error("Expected duplicate validation."); }
    catch (error) {
      expect(error).toBeInstanceOf(TreeValidationError);
      expect(error).toMatchObject({ issue: { code: "node" }, message: "Tree items need unique IDs, labels and a supported kind." });
    }
    expect(() => validateTreeNodes(nodes)).not.toThrow();
  });

  it("merges tree and picker labels, formats counts and retains explicit host names", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "ar-EG", dir: "rtl", messages: {
      treeView: { label: "المستندات", expand: name => `فتح ${name}`, keyboardShortcuts: "اختصارات", empty: "لا توجد ملفات" },
      folderPicker: { choose: "اختيار المجلد", chosen: (button, folder) => `${folder} — ${button}` },
    } }, createElement(Fragment, null,
      createElement(TreeView, { nodes, scopeKey: "tree", onSelect: noop, labels: { keyboardHelp: "Local keyboard help" }, dir: "ltr" }),
      createElement(FolderPicker, { nodes, scopeKey: "picker", onChange: noop, value: nodes[0]!, buttonLabel: "Explicit destination" }),
      createElement(TreeView, { nodes: [], scopeKey: "empty", onSelect: noop, label: "Explicit tree" }),
    )));
    for (const value of ["Host folder", "المستندات", "فتح Host folder", "اختصارات", "Local keyboard help", "Host folder — Explicit destination", "لا توجد ملفات", "Explicit tree"]) expect(html.includes(value), value).toBe(true);
    expect(html).toContain('class="pk-tree-count" aria-hidden="true">٢</span>');
    expect(html).toContain('dir="ltr" class="pk-tree-view"');
    expect(html).toContain('dir="rtl" class="pk-tree-view"');
  });

  it("translates invalid data from its typed reason and preserves native direction", () => {
    const invalid = renderToStaticMarkup(createElement(LocaleProvider, { messages: { treeView: { validationIssue: issue => `Baumfehler: ${issue.code}` } } }, createElement(TreeView, { nodes: [nodes[0]!, nodes[0]!], scopeKey: "invalid", onSelect: noop })));
    expect(invalid).toContain('role="alert">Baumfehler: node</p>');
    const native = renderToStaticMarkup(createElement("section", { dir: "rtl" }, createElement(TreeView, { nodes, scopeKey: "native", onSelect: noop })));
    expect(native).not.toContain('dir="ltr"');
    expect(native).toMatch(/^<section dir="rtl"><div class="pk-tree-view"/);
  });

  it("localizes editor controls and feature warnings without translating document content", () => {
    const source = "![Host alt](host.png)";
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "ar-EG", dir: "rtl", messages: { documentEditor: {
      title: "Provider document", saved: "Gespeichert", source: "Markdown-Quelle", featureName: issue => `Format ${issue}`,
      unsupportedFeatures: features => `Quelle behalten: ${features.join("; ")}`, bold: "Fett", save: "Speichern",
      characterCount: count => createElement(Fragment, null, "Zeichen: ", count),
    } } }, createElement(DocumentEditor, { documentId: "host", initialValue: source, title: "Host document", onSave: async () => {}, labels: { save: "Explicit save" }, dir: "ltr" })));
    for (const text of ["Host document", "Host alt", "Gespeichert", "Markdown-Quelle", "Quelle behalten: Format images", "Fett", "Explicit save"]) expect(html.includes(text), text).toBe(true);
    expect(html).toContain(`Zeichen: <strong>${new Intl.NumberFormat("ar-EG").format(source.length)}</strong>`);
    expect(html).toContain('dir="ltr" class="pk-document-editor"');
    expect(html).not.toContain("Provider document");
  });

  it("scopes workspace labels and descendant direction while retaining host navigation data", () => {
    const props = { nodes, scopeKey: "workspace", loadDocument: async () => ({ markdown: "Host text" }), onSaveDocument: async () => {} };
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: {
      documentWorkspace: { title: "Dokumentbereich", description: "Dokumente nach Ordner", navigation: "Ordnerliste", resizeNavigation: "Ordnerbreite", select: "Dokument auswählen", browse: "Durchsuchen" },
      treeView: { label: "Dokumente" },
    } }, createElement(DocumentWorkspace, { ...props, labels: { browse: "Explicit browse" }, dir: "ltr" })));
    for (const text of ["Dokumentbereich", "Dokumente nach Ordner", "Ordnerliste", "Ordnerbreite", "Dokument auswählen", "Explicit browse", "Host folder"]) expect(html.includes(text), text).toBe(true);
    expect(html).toContain('dir="ltr" class="pk-document-workspace"');
    expect(html).toContain('dir="ltr" class="pk-tree-view"');
    expect(html).toContain(`aria-valuetext="${new Intl.NumberFormat("de-DE", { style: "percent" }).format(0.3)}"`);
    const native = renderToStaticMarkup(createElement("section", { dir: "rtl" }, createElement(DocumentWorkspace, props)));
    expect(native).not.toContain('dir="ltr"');
  });
});
