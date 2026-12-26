import { useCallback, useRef, useState } from "react";
import { Button, Checkbox, DocumentEditor, DocumentWorkspace, FolderPicker, type TreeLoadContext, type TreeNode, type WorkspaceDocument } from "@evenkit/ui";

const initialDocument = "# Release notes\n\nThis release brings folder navigation, document editing, and draft recovery into one workspace.\n\n## What changed\n\n- Browse project files by folder.\n- Restore an unfinished draft after a failed save.\n- Preview the document before sharing.\n\n## Release configuration\n\n```ts\nconst release = { status: 'ready' };\n```";
const nodes: readonly TreeNode[] = [{ id: "product", label: "Product", kind: "folder", children: [{ id: "release", label: "Release notes", kind: "document" }, { id: "brief", label: "Project brief", kind: "document" }, { id: "archive", label: "Archive", kind: "folder", children: [] }] }, { id: "research", label: "Research", kind: "folder" }];
function delay(signal: AbortSignal, ms = 250) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException("Cancelled", "AbortError")); return; }
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, ms);
    function abort() { clearTimeout(timer); reject(new DOMException("Cancelled", "AbortError")); }
    signal.addEventListener("abort", abort, { once: true });
  });
}
function EditorExample() {
  const [fail, setFail] = useState(false), failure = useRef(false);
  const [saveCount, setSaveCount] = useState(0), [slow, setSlow] = useState(false);
  const [initial] = useState(() => { try { return localStorage.getItem("evenkit.catalog.document-editor.saved") ?? initialDocument; } catch { return initialDocument; } });
  const [saved, setSaved] = useState(initial);
  return <div className="pk-document-editor-demo"><DocumentEditor documentId="catalog:release-notes" title="Release notes" initialValue={initial} draftKey="evenkit.catalog.document-editor.draft" onSave={async (markdown, { signal }) => {
    const shouldFail = failure.current; failure.current = false; setFail(false);
    await delay(signal, slow ? 1200 : 250);
    if (shouldFail) throw new Error("The save failed. Your text is still here.");
    localStorage.setItem("evenkit.catalog.document-editor.saved", markdown); setSaved(markdown); setSaveCount(value => value + 1);
  }} /><details className="pk-document-editor-demo-saved"><summary>Saved Markdown</summary><pre aria-label="Saved Markdown">{saved}</pre><p role="status">{saveCount} saves completed.</p></details><section className="pk-document-editor-demo-options" aria-label="Editor preview options"><h4>Preview options</h4><div className="pk-document-editor-demo-controls"><Checkbox label="Fail the next save" checked={fail} onCheckedChange={value => { failure.current = value === true; setFail(value === true); }} /><Checkbox label="Delay saves" checked={slow} onCheckedChange={value => setSlow(value === true)} /></div><p>Drafts and saved text stay in this browser. Reload after an unsuccessful save to try draft recovery.</p></section></div>;
}
function WorkspaceExample() {
  const [failFolder, setFailFolder] = useState(false), folderFailure = useRef(false);
  const [failDocument, setFailDocument] = useState(false), documentFailure = useRef(false);
  const [folder, setFolder] = useState<TreeNode | null>(null);
  const records = useRef<Record<string, WorkspaceDocument>>({ release: { markdown: initialDocument, revision: "1" }, brief: { markdown: "# Project brief\n\nDefine the audience, scope and delivery date.", revision: "1" }, interviews: { markdown: "# Interviews\n\nRecord the questions and findings.", revision: "1" } });
  const [saves, setSaves] = useState(0), [alternate, setAlternate] = useState(false);
  const currentNodes: readonly TreeNode[] = alternate ? [{ id: "handbook", label: "Handbook", kind: "folder", children: [] }] : nodes;
  const scope = alternate ? "alternate" : "documents";
  const loadChildren = useCallback(async (node: TreeNode, { signal }: TreeLoadContext) => {
    const fail = folderFailure.current; folderFailure.current = false; setFailFolder(false);
    await delay(signal);
    if (fail) throw new Error("Research could not be loaded.");
    return node.id === "research" ? [{ id: "interviews", label: "Interviews", kind: "document" as const }, { id: "studies", label: "Studies", kind: "folder" as const, children: [] }] : [];
  }, []);
  return <div className="pk-document-editor-demo"><DocumentWorkspace nodes={currentNodes} scopeKey={`catalog:${scope}`} title="Project documents" defaultExpandedIds={["product"]} loadChildren={loadChildren} draftKeyPrefix="evenkit.catalog.workspace.draft" loadDocument={async (node, { signal }) => {
    const fail = documentFailure.current; documentFailure.current = false; setFailDocument(false); await delay(signal);
    if (fail) throw new Error("The document could not be opened.");
    return records.current[node.id] ?? { markdown: "", revision: "1" };
  }} onSaveDocument={async (node, markdown, { signal, revision }) => {
    await delay(signal);
    const previous = records.current[node.id];
    if (previous && previous.revision !== revision) throw new Error("A newer revision is available. Reopen the document before saving.");
    const next = { markdown, revision: String(Number(previous?.revision ?? 0) + 1) };
    records.current[node.id] = next; setSaves(value => value + 1); return next;
  }} /><div className="pk-document-editor-demo-footer"><FolderPicker nodes={currentNodes} scopeKey={`catalog:folder-picker:${scope}`} defaultExpandedIds={["product"]} loadChildren={loadChildren} value={folder} onChange={setFolder} /><p role="status">{saves} workspace saves completed.</p>{folder ? <p role="status">Destination: {folder.label}</p> : null}</div><section className="pk-document-editor-demo-options" aria-label="Workspace preview options"><h4>Preview options</h4><div className="pk-document-editor-demo-controls"><Button variant="outline" data-preview-workspace-switch onClick={() => { setAlternate(value => !value); setFolder(null); }}>Switch workspace</Button><Checkbox label="Fail the next folder load" checked={failFolder} onCheckedChange={value => { folderFailure.current = value === true; setFailFolder(value === true); }} /><Checkbox label="Fail the next document load" checked={failDocument} onCheckedChange={value => { documentFailure.current = value === true; setFailDocument(value === true); }} /><Button variant="outline" onClick={() => { folderFailure.current = true; setFailFolder(true); }}>Prepare folder error</Button></div></section></div>;
}
export function EditorTreePreview({ id }: { id: string }) { return id === "document-editor" ? <EditorExample /> : <WorkspaceExample />; }
