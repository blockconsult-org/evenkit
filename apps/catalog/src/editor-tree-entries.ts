import type { CatalogEntry } from "./catalog-types.js";

export const editorTreeEntries: readonly CatalogEntry[] = [
  {
    id: "document-editor", name: "Document editor", group: "Compositions",
    description: "Edit rich text or Markdown, preview the result, undo changes and recover drafts after a failed save.",
    tags: ["editor", "markdown", "rich text", "autosave", "draft", "document"],
    source: "Evenkit · Markdown document editor", sourceUrl: "https://github.com/syntax-tree/mdast-util-from-markdown",
    usage: `"use client";
import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { DocumentEditor, type DocumentSaveContext } from "@evenkit/ui";

export function DocumentPage({ markdown, save }: {
  markdown: string;
  save: (markdown: string, context: DocumentSaveContext) => Promise<void>;
}) {
  return <DocumentEditor documentId="workspace:release-notes" title="Release notes"
    initialValue={markdown} onSave={save} autosaveDelay={1000} />;
}
// Add an account-scoped draftKey to opt in to browser draft recovery.
// A save callback must reject on failure and honor the AbortSignal.
// Remount with a new documentId to replace the editing session deliberately.`,
  },
  {
    id: "document-workspace", name: "Document workspace", group: "Compositions",
    description: "Browse lazy-loaded folders with a keyboard, choose a destination, resize panes and edit documents with save and load recovery.",
    tags: ["tree", "folders", "documents", "workspace", "resize", "keyboard"],
    source: "Evenkit · WAI-ARIA tree navigation", sourceUrl: "https://www.w3.org/WAI/ARIA/apg/patterns/treeview/",
    usage: `"use client";
import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { DocumentWorkspace, type DocumentWorkspaceProps, type TreeNode } from "@evenkit/ui";

const nodes: readonly TreeNode[] = [
  { id: "projects", label: "Projects", kind: "folder", children: [
    { id: "brief", label: "Project brief", kind: "document" }
  ] },
  { id: "archive", label: "Archive", kind: "folder" }
];
export function ProjectDocuments({ loadDocument, loadChildren, onSaveDocument }: Pick<DocumentWorkspaceProps, "loadDocument" | "loadChildren" | "onSaveDocument">) {
  return <DocumentWorkspace scopeKey="workspace:permissions-v1" nodes={nodes}
    defaultExpandedIds={["projects"]} loadDocument={loadDocument}
    {...(loadChildren ? { loadChildren } : {})} onSaveDocument={onSaveDocument} />;
}
// Return the new markdown/revision from onSaveDocument for versioned storage.
// Scope changes abort outstanding loads and reset cached folder children.`,
  },
];
