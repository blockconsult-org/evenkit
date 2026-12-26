import { fromMarkdown } from "mdast-util-from-markdown";

/** The rich editor's portable Markdown format: paragraphs, headings, emphasis,
 * links, lists, quotes and code. Raw HTML is always displayed as text. */
export function safeDocumentLink(value: string): string | null {
  const url = value.trim();
  if (!url || [...url].some(character => character.charCodeAt(0) <= 32 || character.charCodeAt(0) === 127) || url.startsWith("//") || url.includes("\\")) return null;
  if (/^(https?:|mailto:)/i.test(url) || /^[#/.]/.test(url) || !/^[a-z][\w+.-]*:/i.test(url)) return url;
  return null;
}
function html(value: string) { return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;"); }
/** Produces escaped, allowlisted HTML from the CommonMark syntax tree. */
export function documentMarkdownToHtml(markdown: string): string {
  const tree = fromMarkdown(markdown);
  const definitions = new Map(tree.children.filter(node => node.type === "definition").map(node => [node.identifier, node.url]));
  function render(node: typeof tree | (typeof tree)["children"][number]): string {
    const children = "children" in node ? node.children.map(render).join("") : "";
    switch (node.type) {
      case "root": return children;
      case "text": return html(node.value).replaceAll("\n", "<br>");
      case "paragraph": return `<p>${children}</p>`;
      case "strong": return `<strong>${children}</strong>`;
      case "emphasis": return `<em>${children}</em>`;
      case "heading": return `<h${node.depth}>${children}</h${node.depth}>`;
      case "break": return "<br>";
      case "blockquote": return `<blockquote>${children}</blockquote>`;
      case "thematicBreak": return "<hr>";
      case "list": return node.ordered ? `<ol start="${node.start ?? 1}">${children}</ol>` : `<ul>${children}</ul>`;
      case "listItem": return `<li>${children}</li>`;
      case "inlineCode": return `<code>${html(node.value)}</code>`;
      case "code": return `<pre><code data-language="${html(node.lang ?? "")}">${html(node.value)}</code></pre>`;
      case "link": case "linkReference": {
        const href = safeDocumentLink(node.type === "link" ? node.url : definitions.get(node.identifier) ?? "");
        return href ? `<a href="${html(href)}" rel="noreferrer">${children}</a>` : children;
      }
      case "image": case "imageReference": return html(node.alt ?? "Image");
      case "html": return `<span>${html(node.value)}</span>`;
      case "definition": return "";
      default: return children || ("value" in node && typeof node.value === "string" ? html(node.value) : "");
    }
  }
  return render(tree) || "<p><br></p>";
}

export type DocumentRichTextIssue = "images" | "html" | "reference-links" | "link-titles" | "extended-markdown";
const documentFeatureNames: Record<DocumentRichTextIssue, string> = { images: "images", html: "HTML", "reference-links": "reference links", "link-titles": "link titles", "extended-markdown": "extended Markdown" };

/** Semantic reasons rich editing cannot preserve the original source. */
export function documentRichTextIssues(markdown: string): readonly DocumentRichTextIssue[] {
  const tree = fromMarkdown(markdown), reasons = new Set<DocumentRichTextIssue>();
  function visit(node: typeof tree | (typeof tree)["children"][number]) {
    if (["image", "imageReference"].includes(node.type)) reasons.add("images");
    if (node.type === "html") reasons.add("html");
    if (["definition", "linkReference"].includes(node.type)) reasons.add("reference-links");
    if (node.type === "link" && node.title) reasons.add("link-titles");
    if ("children" in node) node.children.forEach(visit);
  }
  visit(tree);
  if (/^\s*[-*+] \[[ xX]\]/m.test(markdown) || /^\|?.+\|.+\n\|?\s*:?-{3,}/m.test(markdown) || /\[\^[^\]]+\]/.test(markdown) || /~~[^~]+~~/.test(markdown) || /^---\n[\s\S]*?\n---(?:\n|$)/.test(markdown)) reasons.add("extended-markdown");
  return [...reasons];
}

/** English compatibility helper; use documentRichTextIssues for translated feedback. */
export function documentRichTextWarnings(markdown: string): readonly string[] {
  return documentRichTextIssues(markdown).map(issue => documentFeatureNames[issue]);
}

/** Distinguishes kit response validation from a host-provided error message. */
export class DocumentResponseError extends Error {
  readonly code = "invalid-response";
  constructor(readonly operation: "load" | "save") {
    super(operation === "load" ? "The document response did not contain Markdown text." : "The save response did not contain Markdown text.");
    this.name = "DocumentResponseError";
  }
}

export function escapeDocumentMarkdown(text: string): string {
  return text.replace(/([\\`*_[\]<>~&])/g, "\\$1")
    .replace(/^(\s*)(#{1,6}|[-+>])(?=\s)/gm, "$1\\$2")
    .replace(/^(\s*)([-=])(?=[\s=-]*$)/gm, "$1\\$2")
    .replace(/^(\s*)(\d+)([.)])(?=\s)/gm, "$1$2\\$3");
}
function codeFence(text: string) { return "`".repeat(Math.max(3, ...[...text.matchAll(/`+/g)].map(match => match[0].length + 1))); }

export type DocumentFormat = "strong" | "em" | "h2" | "ul" | "ol" | "pre" | "a";
/** Formats a source selection without allowing marks to span paragraph boundaries. */
export function formatDocumentMarkdownSelection(selected: string, format: DocumentFormat, href = ""): string {
  const text = selected || "Text";
  if (format === "pre") { const fence = codeFence(text); return `\n\n${fence}\n${text}\n${fence}\n\n`; }
  if (format === "ul" || format === "ol") return `\n\n${text.split(/\n+/).map((line, index) => `${format === "ol" ? `${index + 1}.` : "-"} ${line}`).join("\n")}\n\n`;
  if (format === "h2") return `\n\n${text.split(/\n\s*\n/).map(paragraph => `## ${paragraph.trim()}`).join("\n\n")}\n\n`;
  return text.split(/(\n\s*\n)/).map((paragraph, index) => {
    if (index % 2) return paragraph;
    return paragraph.replace(/^(\s*)(.*?)(\s*)$/s, (_, before: string, content: string, after: string) => {
      if (!content) return paragraph;
      const mark = format === "strong" ? "**" : "*";
      const formatted = format === "a" ? `[${content}](${href.replaceAll("(", "%28").replaceAll(")", "%29")})` : `${mark}${content}${mark}`;
      return `${before}${formatted}${after}`;
    });
  }).join("");
}

/** Serializes the editable DOM, dropping executable elements and all style/event attributes. */
export function serializeDocumentEditor(root: HTMLElement): string {
  function visit(node: Node, inCode = false): string {
    if (node.nodeType === 3) return inCode ? node.textContent ?? "" : escapeDocumentMarkdown(node.textContent ?? "");
    if (node.nodeType !== 1) return "";
    const element = node as HTMLElement, tag = element.tagName.toLowerCase();
    if (["script", "style", "iframe", "object", "img", "svg"].includes(tag)) return "";
    if (tag === "br") return "\n";
    if (tag === "hr") return "---\n\n";
    if (tag === "pre") {
      const text = element.textContent ?? "", fence = codeFence(text);
      const language = element.querySelector("code")?.dataset.language?.replace(/[^\w+-]/g, "") ?? "";
      return `${fence}${language}\n${text}\n${fence}\n\n`;
    }
    const children = [...element.childNodes].map(child => visit(child, inCode || tag === "code")).join("");
    if (["strong", "b"].includes(tag)) return children.replace(/^(\s*)(.*?)(\s*)$/s, (_, before: string, text: string, after: string) => text ? `${before}**${text}**${after}` : children);
    if (["em", "i"].includes(tag)) return children.replace(/^(\s*)(.*?)(\s*)$/s, (_, before: string, text: string, after: string) => text ? `${before}*${text}*${after}` : children);
    if (tag === "code") { const fence = "`".repeat(Math.max(1, ...[...children.matchAll(/`+/g)].map(match => match[0].length + 1))); const pad = /^[ `]|[ `]$/.test(children) && /[^ ]/.test(children) ? " " : ""; return `${fence}${pad}${children}${pad}${fence}`; }
    if (tag === "a") { const href = safeDocumentLink(element.getAttribute("href") ?? ""); return href ? `[${children}](${href.replaceAll("(", "%28").replaceAll(")", "%29")})` : children; }
    if (/^h[1-6]$/.test(tag)) return `${"#".repeat(Number(tag[1]))} ${children.trim()}\n\n`;
    if (tag === "blockquote") return children.trim().split("\n").map(line => `> ${line}`).join("\n") + "\n\n";
    if (tag === "ul" || tag === "ol") return [...element.children].map((child, index) => {
      const marker = tag === "ol" ? `${Number(element.getAttribute("start") ?? 1) + index}.` : "-";
      return `${marker} ${visit(child).trim().replace(/\n/g, "\n" + " ".repeat(marker.length + 1))}`;
    }).join("\n") + "\n\n";
    if (tag === "p" || tag === "div") return `${children}\n\n`;
    return children;
  }
  return [...root.childNodes].map(node => visit(node)).join("").trim();
}

export interface DocumentDraft { version: 1; documentId: string; markdown: string; base: string; updatedAt: string }
export function parseDocumentDraft(value: string | null, documentId: string): DocumentDraft | null {
  if (!value) return null;
  try {
    const data: unknown = JSON.parse(value);
    if (!data || typeof data !== "object" || !("version" in data) || data.version !== 1 || !("documentId" in data) || data.documentId !== documentId || !("markdown" in data) || typeof data.markdown !== "string" || !("base" in data) || typeof data.base !== "string" || !("updatedAt" in data) || typeof data.updatedAt !== "string") return null;
    return { version: 1, documentId, markdown: data.markdown, base: data.base, updatedAt: data.updatedAt };
  } catch { return null; }
}
