import { describe, expect, it } from "vitest";
import { documentMarkdownToHtml, documentRichTextWarnings, escapeDocumentMarkdown, formatDocumentMarkdownSelection, parseDocumentDraft, safeDocumentLink } from "./document-editor-model.js";
import { validateTreeNodes } from "./tree-view.js";

describe("document format boundaries", () => {
  it("escapes pasted executable content and rejects executable link schemes", () => {
    const result = documentMarkdownToHtml('<img src=x onerror="alert(1)">\n\n[Open](javascript:alert%281%29)\n\n**safe**');
    expect(result).not.toContain("<img");
    expect(result).not.toContain('href="javascript:');
    expect(result).toContain("&lt;img");
    expect(result).toContain("<strong>safe</strong>");
    expect(safeDocumentLink("java\nscript:alert(1)")).toBeNull();
    expect(safeDocumentLink("//example.org/path")).toBeNull();
    expect(safeDocumentLink("https://example.org/docs")).toBe("https://example.org/docs");
  });
  it("keeps nested marks and list structure while preserving code whitespace", () => {
    const html = documentMarkdownToHtml("**First *emphasis***\n\n10. Parent\n    - Child\n\n````ts\n```\n\n\nlast\n````");
    expect(html).toContain("<strong>First <em>emphasis</em></strong>");
    expect(html).toContain('<ol start="10"><li><p>Parent</p><ul>');
    expect(html).toContain("```\n\n\nlast");
    expect(documentMarkdownToHtml(escapeDocumentMarkdown("- literal\n+ also literal\n1. literal\n1) literal"))).not.toContain("<ul>");
    expect(documentMarkdownToHtml(escapeDocumentMarkdown("1. literal\n1) literal"))).not.toContain("<ol");
    const literal = documentMarkdownToHtml(escapeDocumentMarkdown("&copy;\n## Literal heading\n---"));
    expect(literal).toContain("&amp;copy;");
    expect(literal).not.toContain("<h2>");
    expect(literal).not.toContain("<hr>");
  });
  it("formats source paragraphs separately and preserves backticks in fenced selections", () => {
    expect(formatDocumentMarkdownSelection("First\n\nSecond", "strong")).toBe("**First**\n\n**Second**");
    const code = formatDocumentMarkdownSelection("```example```", "pre");
    expect(code).toContain("````\n```example```\n````");
    expect(documentMarkdownToHtml(code)).toContain("```example```");
    expect(formatDocumentMarkdownSelection("Link", "a", "/docs/(draft)")).toBe("[Link](/docs/%28draft%29)");
  });
  it("keeps unsupported rich constructs in source mode and validates scoped drafts", () => {
    expect(documentRichTextWarnings("![Alt](logo.png)\n\n<div>Text</div>\n\n[link][ref]\n\n[ref]: /docs")).toEqual(["images", "HTML", "reference links"]);
    expect(documentRichTextWarnings("# Heading\n\n- Plain\n- **Bold**\n\n```js\nconst a = 1;\n```")).toEqual([]);
    const draft = { version: 1, documentId: "workspace:a", markdown: "draft", base: "saved", updatedAt: "2026-11-19T10:00:00Z" };
    expect(parseDocumentDraft(JSON.stringify(draft), "workspace:a")).toEqual(draft);
    expect(parseDocumentDraft(JSON.stringify(draft), "workspace:b")).toBeNull();
    expect(parseDocumentDraft('{"version":1}', "workspace:a")).toBeNull();
  });
});

describe("tree identity validation", () => {
  it("rejects duplicates across lazily loaded branches and cycles", () => {
    expect(() => validateTreeNodes([{ id: "existing", label: "Duplicate", kind: "document" }], new Set(["existing"]))).toThrow(/unique IDs/);
    expect(() => validateTreeNodes([{ id: "folder", label: "Folder", kind: "folder", children: [{ id: "folder", label: "Cycle", kind: "folder" }] }])).toThrow(/unique IDs/);
    expect(() => validateTreeNodes([{ id: "one", label: "One", kind: "folder", children: [] }])).not.toThrow();
  });
});
