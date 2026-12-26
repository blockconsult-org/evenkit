"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "./button.js";
import { ArrowLeftIcon, CircleAlertIcon, FileTextIcon, FolderIcon } from "./icons.js";
import { Spinner } from "./feedback.js";
import { classes } from "./classes.js";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "./dialog.js";
import { DocumentEditor, type DocumentSaveContext } from "./document-editor.js";
import { TreeView, type TreeLoadContext, type TreeNode, type TreeViewProps } from "./tree-view.js";
import { DocumentResponseError } from "./document-editor-model.js";
import { LocaleDirectionProvider, useComponentLabels, useLocaleDirection, useLocaleFormatters } from "./localization.js";

export interface DocumentWorkspaceLabels {
  title: string; description: string; navigation: string; resizeNavigation: string; back: string; folder: string; readOnly: string; document: string;
  loading: string; unavailable: string; loadFailed: string; invalidLoadResponse: string; retry: string; select: string; emptyFolder: string; choose: string; browse: string;
  leaveTitle: string; leaveDescription: (hasDraftStorage: boolean) => string; keepEditing: string; leave: string;
}
const defaultLabels: DocumentWorkspaceLabels = {
  title: "Document workspace", description: "Documents, organized by folder.", navigation: "Document navigation", resizeNavigation: "Resize document navigation", back: "Back to folders", folder: "Folder", readOnly: "Read only", document: "Document",
  loading: "Loading document…", unavailable: "Document unavailable", loadFailed: "The document could not be loaded.", invalidLoadResponse: "The document response did not contain Markdown text.", retry: "Retry document",
  select: "Select a document", emptyFolder: "This folder is empty. Choose another folder to find a document.", choose: "Choose a document in the folder list to start reading or editing.", browse: "Browse documents",
  leaveTitle: "Leave this document?", leaveDescription: hasDraftStorage => hasDraftStorage ? "Your unsaved text remains in the browser draft when storage is available." : "Your unsaved text will be lost. Save the document before switching to keep it.", keepEditing: "Keep editing", leave: "Leave document",
};
declare module "./localization.js" { interface KitMessageCatalog { documentWorkspace: DocumentWorkspaceLabels } }
type LoadError = { kind: "host"; message: string } | { kind: "response" | "load" };

export interface WorkspaceDocument { markdown: string; /** Application revision for optimistic concurrency. */ revision?: string }
export interface WorkspaceSaveContext extends DocumentSaveContext { revision?: string }
export interface DocumentWorkspaceProps extends Pick<TreeViewProps, "nodes" | "scopeKey" | "loadChildren" | "defaultExpandedIds"> {
  loadDocument: (node: TreeNode, context: TreeLoadContext) => Promise<WorkspaceDocument>;
  onSaveDocument: (node: TreeNode, markdown: string, context: WorkspaceSaveContext) => Promise<WorkspaceDocument | void>;
  title?: string;
  /** Opt in to drafts. Include an account identifier in this prefix. */
  draftKeyPrefix?: string;
  readOnly?: boolean;
  initialSidebarPercent?: number;
  onSidebarResize?: (percent: number) => void;
  className?: string;
  labels?: Partial<DocumentWorkspaceLabels>;
  dir?: "ltr" | "rtl" | "auto";
}
function width(value: number) { return Math.min(60, Math.max(20, Number.isFinite(value) ? value : 30)); }
export function DocumentWorkspace(props: DocumentWorkspaceProps) { return <WorkspaceSession key={props.scopeKey} {...props} />; }
function WorkspaceSession({ nodes, scopeKey, loadChildren, defaultExpandedIds, loadDocument, onSaveDocument, title: suppliedTitle, draftKeyPrefix, readOnly, initialSidebarPercent = 30, onSidebarResize, className, labels: overrides, dir: suppliedDir }: DocumentWorkspaceProps) {
  const labels = useComponentLabels("documentWorkspace", defaultLabels, overrides);
  const inheritedDir = useLocaleDirection(), dir = suppliedDir ?? inheritedDir;
  const { formatNumber } = useLocaleFormatters();
  const title = suppliedTitle ?? labels.title;
  const [selected, setSelected] = useState<TreeNode | null>(null);
  const [documentValue, setDocumentValue] = useState<{ id: string; value: WorkspaceDocument } | null>(null);
  const [loading, setLoading] = useState(false), [error, setError] = useState<LoadError | null>(null);
  const errorText = error?.kind === "host" ? error.message : error?.kind === "response" ? labels.invalidLoadResponse : error ? labels.loadFailed : "";
  const [retry, setRetry] = useState(0), [dirty, setDirty] = useState(false);
  const [next, setNext] = useState<TreeNode | null>(null);
  const [percent, setPercent] = useState(() => width(initialSidebarPercent));
  const [mobileDetail, setMobileDetail] = useState(false);
  const [location, setLocation] = useState<readonly string[]>([]);
  const container = useRef<HTMLDivElement>(null), detail = useRef<HTMLDivElement>(null);
  const loader = useRef(loadDocument), saver = useRef(onSaveDocument);
  loader.current = loadDocument; saver.current = onSaveDocument;
  const sidebarId = useId(), detailId = useId();
  useEffect(() => {
    const controller = new AbortController();
    setDocumentValue(null); setError(null); setDirty(false);
    if (!selected || selected.kind !== "document") { setLoading(false); return () => controller.abort(); }
    const node = selected;
    setLoading(true);
    void (async () => {
      try {
        const value = await loader.current(node, { signal: controller.signal, scopeKey });
        if (controller.signal.aborted) return;
        if (!value || typeof value.markdown !== "string") throw new DocumentResponseError("load");
        setDocumentValue({ id: node.id, value });
      } catch (cause) { if (!controller.signal.aborted) setError(cause instanceof DocumentResponseError ? { kind: "response" } : cause instanceof Error && cause.message.trim() ? { kind: "host", message: cause.message } : { kind: "load" }); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    })();
    return () => controller.abort();
  }, [selected, retry, scopeKey]);
  useLayoutEffect(() => {
    // The host can be a narrow pane inside a desktop workspace.
    const sidebar = container.current?.querySelector(".pk-document-workspace-sidebar");
    if (mobileDetail && sidebar && getComputedStyle(sidebar).display === "none") detail.current?.focus();
  }, [mobileDetail, selected?.id]);
  function openNode(node: TreeNode) {
    const item = [...container.current?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? []].find(element => element.dataset.nodeId === node.id);
    const folders: string[] = [];
    for (let parent = item?.parentElement?.closest<HTMLElement>('[role="treeitem"]'); parent; parent = parent.parentElement?.closest<HTMLElement>('[role="treeitem"]')) {
      const label = parent.getAttribute("aria-label"); if (label) folders.unshift(label);
    }
    setLocation(folders); setSelected(node); setMobileDetail(node.kind === "document");
  }
  function select(node: TreeNode) {
    if (selected?.id === node.id) { setMobileDetail(node.kind === "document"); return; }
    if (dirty) { setNext(node); return; }
    openNode(node);
  }
  function resize(nextPercent: number) { const value = width(nextPercent); setPercent(value); onSidebarResize?.(value); }
  function backToFolders() { setMobileDetail(false); requestAnimationFrame(() => container.current?.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')?.focus()); }
  return <LocaleDirectionProvider dir={dir}><section dir={dir} className={classes("pk-document-workspace", className)} aria-label={title}>
    <header className="pk-document-workspace-header"><h3>{title}</h3><p>{labels.description}</p></header>
    <div ref={container} className="pk-document-workspace-panes" data-detail={mobileDetail || undefined} style={{ "--pk-workspace-sidebar": `${percent}%` } as CSSProperties}>
      <aside id={sidebarId} className="pk-document-workspace-sidebar" aria-label={labels.navigation}><TreeView nodes={nodes} scopeKey={scopeKey} selectedId={selected?.id ?? null} onSelect={select} {...(loadChildren ? { loadChildren } : {})} {...(defaultExpandedIds ? { defaultExpandedIds } : {})} /></aside>
      <div role="separator" tabIndex={0} aria-label={labels.resizeNavigation} aria-orientation="vertical" aria-controls={sidebarId} aria-valuemin={20} aria-valuemax={60} aria-valuenow={Math.round(percent)} aria-valuetext={formatNumber(percent / 100, { style: "percent" })} className="pk-document-workspace-resizer"
        onKeyDown={event => { const rtl = container.current && getComputedStyle(container.current).direction === "rtl"; if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) { event.preventDefault(); resize(event.key === "Home" ? 20 : event.key === "End" ? 60 : percent + (event.key === "ArrowRight" ? 2 : -2) * (rtl ? -1 : 1)); } }}
        onPointerDown={event => { if (event.button !== 0) return; event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerMove={event => { if (!event.currentTarget.hasPointerCapture(event.pointerId) || !container.current) return; const bounds = container.current.getBoundingClientRect(); const rtl = getComputedStyle(container.current).direction === "rtl"; resize((rtl ? bounds.right - event.clientX : event.clientX - bounds.left) / bounds.width * 100); }}
        onPointerUp={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }} />
      <div id={detailId} ref={detail} className="pk-document-workspace-detail" tabIndex={-1}>
        <div className="pk-document-workspace-context" hidden={!selected}><Button className="pk-document-workspace-back" size="sm" variant="ghost" startIcon={<ArrowLeftIcon size="sm" />} onClick={backToFolders}>{labels.back}</Button><p className="pk-document-workspace-location"><FolderIcon size="sm" aria-hidden="true" /><span>{location.length ? location.join(" / ") : title}</span></p><span className="pk-document-workspace-kind">{selected?.kind === "folder" ? labels.folder : readOnly ? labels.readOnly : labels.document}</span></div>
        {loading ? <div className="pk-document-workspace-state" role="status"><span className="pk-document-workspace-state-icon" aria-hidden="true"><Spinner /></span><h4>{labels.loading}</h4><p>{selected?.label}</p></div> : error ? <div className="pk-document-workspace-state" data-tone="error" role="alert"><span className="pk-document-workspace-state-icon" aria-hidden="true"><CircleAlertIcon /></span><h4>{labels.unavailable}</h4><p>{errorText}</p><Button variant="outline" onClick={() => setRetry(value => value + 1)}>{labels.retry}</Button></div> : selected?.kind === "document" && documentValue?.id === selected.id ? <DocumentEditor documentId={`${scopeKey}:${selected.id}`} title={selected.label} initialValue={documentValue.value.markdown} onDirtyChange={setDirty} {...(draftKeyPrefix ? { draftKey: `${draftKeyPrefix}:${selected.id}` } : {})} {...(readOnly !== undefined ? { readOnly } : {})}
          onSave={async (markdown, context) => {
            const result = await saver.current(selected, markdown, { ...context, ...(documentValue.value.revision ? { revision: documentValue.value.revision } : {}) });
            if (context.signal.aborted) return;
            if (result && typeof result.markdown !== "string") throw new DocumentResponseError("save");
            setDocumentValue(previous => previous?.id === selected.id ? { id: selected.id, value: result ?? { ...previous.value, markdown } } : previous);
          }} />
          : <div className="pk-document-workspace-state pk-document-workspace-empty"><span className="pk-document-workspace-state-icon" aria-hidden="true">{selected?.kind === "folder" ? <FolderIcon size="lg" /> : <FileTextIcon size="lg" />}</span><h4>{selected?.kind === "folder" ? selected.label : labels.select}</h4><p>{selected?.kind === "folder" && selected.children?.length === 0 ? labels.emptyFolder : labels.choose}</p><Button size="sm" variant="outline" startIcon={<FolderIcon size="sm" />} onClick={() => container.current?.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')?.focus()}>{labels.browse}</Button></div>}
      </div>
    </div>
    <Dialog open={Boolean(next)} onOpenChange={open => { if (!open) setNext(null); }}><DialogContent><DialogTitle>{labels.leaveTitle}</DialogTitle><DialogDescription>{labels.leaveDescription(Boolean(draftKeyPrefix))}</DialogDescription><DialogFooter><Button variant="outline" onClick={() => setNext(null)}>{labels.keepEditing}</Button><Button variant="destructive" onClick={() => { const node = next; setNext(null); setDirty(false); if (node) openNode(node); }}>{labels.leave}</Button></DialogFooter></DialogContent></Dialog>
  </section></LocaleDirectionProvider>;
}
