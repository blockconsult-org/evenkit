"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "./button.js";
import { IconButton } from "./icon-button.js";
import { BoldIcon, CircleAlertIcon, CircleCheckIcon, ClockIcon, FileTextIcon, HeadingIcon, ListIcon, SaveIcon, TypeIcon, Undo2Icon, EyeIcon } from "./icons.js";
import { CodeXmlIcon } from "./icons-technology.js";
import { Spinner } from "./feedback.js";
import { Italic, Link2, ListOrdered, Redo2 } from "lucide-react";
import { ChatMarkdown } from "./chat-markdown.js";
import { classes } from "./classes.js";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "./dialog.js";
import { Textarea, TextField } from "./field.js";
import { documentMarkdownToHtml, documentRichTextIssues, DocumentResponseError, formatDocumentMarkdownSelection, parseDocumentDraft, safeDocumentLink, serializeDocumentEditor, type DocumentDraft, type DocumentRichTextIssue } from "./document-editor-model.js";
import { LocaleDirectionProvider, useComponentLabels, useLocaleDirection, useLocaleFormatters } from "./localization.js";

export interface DocumentEditorLabels {
  title: string; saving: string; notSaved: string; draftAvailable: string; unsaved: string; saved: string;
  discardChanges: string; retrySave: string; save: string; saveFailed: string; responseError: (operation: "load" | "save") => string;
  storageUnavailable: string; recoveryTitle: string; recoveryDescription: (conflict: boolean) => string; restoreDraft: string; discardDraft: string;
  editorMode: string; rich: string; markdown: string; preview: string; readOnly: string; readingPreview: string; autosavePaused: string; autosaveOn: string;
  featureName: (issue: DocumentRichTextIssue) => string; unsupportedFeatures: (features: readonly string[]) => string;
  formatting: string; textFormatting: string; insertions: string; history: string; bold: string; italic: string; heading: string;
  bulletList: string; numberedList: string; codeBlock: string; link: string; undo: string; redo: string;
  content: string; source: string; characterCount: (formattedCount: ReactNode, count: number) => ReactNode; readOnlyPreview: string;
  addLink: string; linkDescription: string; invalidLink: string; linkAddress: string; cancel: string; insertLink: string;
  discardTitle: string; discardDescription: string; keepEditing: string; emptyText: string; emptyCode: string; emptyLink: string;
}
const defaultLabels: DocumentEditorLabels = {
  title: "Document", saving: "Saving…", notSaved: "Changes not saved", draftAvailable: "Draft available", unsaved: "Unsaved changes", saved: "All changes saved",
  discardChanges: "Discard changes", retrySave: "Retry save", save: "Save document", saveFailed: "The document could not be saved. Try again.", responseError: operation => new DocumentResponseError(operation).message,
  storageUnavailable: "Browser draft storage is unavailable. Save before leaving this page.", recoveryTitle: "A draft is ready to restore",
  recoveryDescription: conflict => `A draft from your previous visit is available.${conflict ? " The saved document has also changed; restoring replaces this editor's text with the draft." : ""}`, restoreDraft: "Restore draft", discardDraft: "Discard draft",
  editorMode: "Editor mode", rich: "Rich text", markdown: "Markdown", preview: "Preview", readOnly: "Read only", readingPreview: "Reading preview", autosavePaused: "Autosave paused", autosaveOn: "Autosave on",
  featureName: issue => ({ images: "images", html: "HTML", "reference-links": "reference links", "link-titles": "link titles", "extended-markdown": "extended Markdown" })[issue],
  unsupportedFeatures: features => `This document contains ${features.join(", ")}. Use Markdown mode to preserve these features.`,
  formatting: "Formatting", textFormatting: "Text formatting", insertions: "Lists and insertions", history: "Edit history", bold: "Bold", italic: "Italic", heading: "Heading",
  bulletList: "Bullet list", numberedList: "Numbered list", codeBlock: "Code block", link: "Link", undo: "Undo", redo: "Redo",
  content: "Document content", source: "Markdown source", characterCount: count => <>{count} characters</>, readOnlyPreview: "Read-only preview",
  addLink: "Add a link", linkDescription: "Use an https, http, mailto or relative address.", invalidLink: "Enter a valid web, email or relative address.", linkAddress: "Link address", cancel: "Cancel", insertLink: "Insert link",
  discardTitle: "Discard unsaved changes?", discardDescription: "The editor will return to the last successfully saved version.", keepEditing: "Keep editing", emptyText: "Text", emptyCode: "Write code", emptyLink: "Link text",
};
declare module "./localization.js" { interface KitMessageCatalog { documentEditor: DocumentEditorLabels } }
type SaveError = { kind: "host"; message: string } | { kind: "response"; operation: "load" | "save" } | { kind: "save" };

export type DocumentEditorMode = "rich" | "source" | "preview";
export interface DocumentSaveContext { documentId: string; signal: AbortSignal }
export interface DocumentEditorProps {
  /** Include the account/workspace scope; changing this ID starts a new editing session. */
  documentId: string;
  initialValue: string;
  title?: string;
  onChange?: (markdown: string) => void;
  onSave: (markdown: string, context: DocumentSaveContext) => Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
  /** Opt in to browser draft storage with an account-scoped key. */
  draftKey?: string;
  autosaveDelay?: number;
  defaultMode?: DocumentEditorMode;
  readOnly?: boolean;
  className?: string;
  labels?: Partial<DocumentEditorLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

/** Markdown is the persisted format. Changing initialValue alone never discards edits. */
export function DocumentEditor(props: DocumentEditorProps) {
  return <EditorSession key={JSON.stringify([props.documentId, props.draftKey])} {...props} />;
}

function EditorSession({ documentId, initialValue, title: suppliedTitle, onChange, onSave, onDirtyChange, draftKey, autosaveDelay = 1000, defaultMode = "rich", readOnly = false, className, labels: overrides, dir: suppliedDir }: DocumentEditorProps) {
  const labels = useComponentLabels("documentEditor", defaultLabels, overrides);
  const { formatNumber } = useLocaleFormatters();
  const inheritedDir = useLocaleDirection(), dir = suppliedDir ?? inheritedDir;
  const title = suppliedTitle ?? labels.title;
  const [markdown, setMarkdown] = useState(initialValue);
  const [saved, setSaved] = useState(initialValue);
  const [mode, setMode] = useState<DocumentEditorMode>(() => defaultMode === "rich" && documentRichTextIssues(initialValue).length ? "source" : defaultMode);
  const [revision, setRevision] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<SaveError | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [recovery, setRecovery] = useState<DocumentDraft | null>(null);
  const [ready, setReady] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const rich = useRef<HTMLDivElement>(null), source = useRef<HTMLTextAreaElement>(null);
  const selection = useRef<Range | null>(null);
  const history = useRef({ entries: [initialValue], index: 0 });
  const latest = useRef(markdown), savedRef = useRef(saved), initial = useRef(initialValue);
  const richWarnings = useMemo(() => documentRichTextIssues(markdown), [markdown]);
  const errorText = error?.kind === "host" ? error.message : error?.kind === "response" ? labels.responseError(error.operation) || defaultLabels.responseError(error.operation) : error ? labels.saveFailed : "";
  const saveCallback = useRef(onSave), changeCallback = useRef(onChange);
  const active = useRef<AbortController | null>(null);
  const alive = useRef(true);
  latest.current = markdown; savedRef.current = saved; saveCallback.current = onSave; changeCallback.current = onChange;
  const dirty = markdown !== saved;
  const editorId = useId(), statusId = useId();

  useEffect(() => {
    alive.current = true;
    if (draftKey) {
      try {
        const draft = parseDocumentDraft(localStorage.getItem(draftKey), documentId);
        if (draft && draft.markdown !== initial.current) setRecovery(draft);
      } catch { setStorageError(true); }
    }
    setReady(true);
    return () => { alive.current = false; active.current?.abort(); active.current = null; };
  }, [documentId, draftKey]);
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => {
    if (!dirty) return;
    const prevent = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [dirty]);
  useEffect(() => {
    if (!draftKey || !ready || recovery) return;
    try {
      if (dirty) localStorage.setItem(draftKey, JSON.stringify({ version: 1, documentId, markdown, base: saved, updatedAt: new Date().toISOString() } satisfies DocumentDraft));
      else localStorage.removeItem(draftKey);
    } catch { setStorageError(true); }
  }, [draftKey, ready, recovery, dirty, documentId, markdown, saved]);
  useLayoutEffect(() => {
    if (mode === "rich" && rich.current) rich.current.innerHTML = documentMarkdownToHtml(latest.current);
    selection.current = null;
  }, [mode, revision]);
  useEffect(() => {
    const remember = () => {
      const current = document.getSelection();
      if (current?.rangeCount && rich.current?.contains(current.anchorNode) && rich.current.contains(current.focusNode)) selection.current = current.getRangeAt(0).cloneRange();
    };
    document.addEventListener("selectionchange", remember);
    return () => document.removeEventListener("selectionchange", remember);
  }, []);

  function change(value: string, render = false) {
    if (readOnly) return;
    if (value !== latest.current) {
      const next = history.current.entries.slice(0, history.current.index + 1);
      next.push(value);
      history.current = { entries: next.slice(-100), index: Math.min(next.length - 1, 99) };
      latest.current = value; setMarkdown(value); setError(null); changeCallback.current?.(value);
    }
    if (render) { if (documentRichTextIssues(value).length) setMode("source"); setRevision(value => value + 1); }
  }
  function moveHistory(delta: number) {
    const state = history.current, index = Math.max(0, Math.min(state.entries.length - 1, state.index + delta));
    if (readOnly || index === state.index) return;
    state.index = index;
    const value = state.entries[index] ?? "";
    if (documentRichTextIssues(value).length) setMode("source");
    latest.current = value; setMarkdown(value); setError(null); changeCallback.current?.(value); setRevision(value => value + 1);
  }
  async function save() {
    if (readOnly || active.current || latest.current === savedRef.current || recovery) return;
    const controller = new AbortController(), snapshot = latest.current;
    active.current = controller; setPending(true); setError(null);
    try {
      await saveCallback.current(snapshot, { documentId, signal: controller.signal });
      if (!alive.current || controller.signal.aborted || active.current !== controller) return;
      savedRef.current = snapshot; setSaved(snapshot);
    } catch (cause) {
      if (!alive.current || controller.signal.aborted || active.current !== controller) return;
      setError(cause instanceof DocumentResponseError ? { kind: "response", operation: cause.operation } : cause instanceof Error && cause.message.trim() ? { kind: "host", message: cause.message } : { kind: "save" });
    } finally {
      if (alive.current && active.current === controller) { active.current = null; setPending(false); }
    }
  }
  useEffect(() => {
    if (!ready || !dirty || pending || error || recovery || readOnly) return;
    const timer = window.setTimeout(() => { void save(); }, Math.max(250, autosaveDelay));
    return () => window.clearTimeout(timer);
  });
  function getRange() {
    const root = rich.current;
    if (!root) return null;
    const range = selection.current?.cloneRange();
    if (range && root.contains(range.startContainer) && root.contains(range.endContainer)) return range;
    const fallback = document.createRange(); fallback.selectNodeContents(root); fallback.collapse(false); return fallback;
  }
  function focusAfter(node: Node) {
    const range = document.createRange(); range.selectNodeContents(node); range.collapse(false);
    const current = document.getSelection(); current?.removeAllRanges(); current?.addRange(range); selection.current = range.cloneRange(); rich.current?.focus();
  }
  function insertPlainText(text: string) {
    const range = getRange(); if (!range || !rich.current) return;
    range.deleteContents(); const node = document.createTextNode(text); range.insertNode(node); focusAfter(node); change(serializeDocumentEditor(rich.current));
  }
  function format(kind: "strong" | "em" | "h2" | "ul" | "ol" | "pre" | "a", href?: string) {
    if (readOnly || mode === "preview") return;
    if (mode === "source") {
      const input = source.current; if (!input) return;
      const start = input.selectionStart, end = input.selectionEnd, selected = markdown.slice(start, end) || labels.emptyText;
      const replacement = formatDocumentMarkdownSelection(selected, kind, href);
      change(markdown.slice(0, start) + replacement + markdown.slice(end));
      requestAnimationFrame(() => { input.focus(); input.setSelectionRange(start, start + replacement.length); }); return;
    }
    const range = getRange(), root = rich.current; if (!range || !root) return;
    const block = ["h2", "ul", "ol", "pre"].includes(kind);
    const element = document.createElement(kind);
    if (block) {
      function topNode(node: Node): Node | null {
        let current: Node | null = node;
        while (current && current.parentNode !== root) current = current.parentNode;
        return current;
      }
      const first = range.startContainer === root ? root.childNodes[range.startOffset] : topNode(range.startContainer);
      const last = range.endContainer === root ? root.childNodes[Math.max(range.startOffset, range.endOffset - 1)] : topNode(range.endContainer);
      if (first && last) { range.setStartBefore(first); range.setEndAfter(last); }
      function blockText(node: Node): string {
        if (node.nodeType === 3) return node.textContent ?? "";
        if (node instanceof Element && node.tagName === "BR") return "\n";
        const text = [...node.childNodes].map(blockText).join("");
        return text + (node instanceof Element && /^(P|DIV|LI|H[1-6]|PRE)$/.test(node.tagName) ? "\n" : "");
      }
      const text = blockText(range.cloneContents()).trimEnd() || (kind === "pre" ? labels.emptyCode : labels.emptyText);
      if (kind === "ul" || kind === "ol") for (const line of text.split("\n").filter(Boolean)) { const item = document.createElement("li"); item.textContent = line; element.append(item); }
      else if (kind === "pre") { const code = document.createElement("code"); code.textContent = text; element.append(code); }
      else element.textContent = text;
      range.deleteContents();
    } else {
      if (!range.collapsed) {
        // Wrap selected text runs separately so an inline mark never contains paragraphs.
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), texts: { text: Text; start: number; end: number }[] = [];
        let current = walker.nextNode();
        while (current) { if (range.intersectsNode(current)) { const text = current as Text; texts.push({ text, start: range.startContainer === text ? range.startOffset : 0, end: range.endContainer === text ? range.endOffset : text.length }); } current = walker.nextNode(); }
        let last: Node | null = null;
        for (const { text, start, end } of texts) {
          if (text.parentElement?.closest(`pre,code,${kind}`)) continue;
          if (start >= end || !text.data.slice(start, end).trim()) continue;
          if (end < text.length) text.splitText(end);
          const selectedText = start ? text.splitText(start) : text;
          const mark = document.createElement(kind);
          if (kind === "a" && href) { mark.setAttribute("href", href); mark.setAttribute("rel", "noreferrer"); }
          selectedText.replaceWith(mark); mark.append(selectedText); last = mark;
        }
        if (last) focusAfter(last);
        change(serializeDocumentEditor(root)); return;
      }
      if (kind === "a" && href) { element.setAttribute("href", href); element.setAttribute("rel", "noreferrer"); }
      element.textContent = kind === "a" ? labels.emptyLink : labels.emptyText;
    }
    range.insertNode(element); focusAfter(element); change(serializeDocumentEditor(root));
  }
  function shortcuts(event: KeyboardEvent<HTMLElement>) {
    if (!(event.ctrlKey || event.metaKey) || readOnly) return;
    const key = event.key.toLowerCase();
    if (key === "z") { event.preventDefault(); moveHistory(event.shiftKey ? 1 : -1); }
    else if (key === "y") { event.preventDefault(); moveHistory(1); }
    else if (key === "s") { event.preventDefault(); void save(); }
    else if (key === "b" || key === "i") { event.preventDefault(); format(key === "b" ? "strong" : "em"); }
  }
  const unavailable = readOnly || mode === "preview" || Boolean(recovery);
  const saveState = pending ? "saving" : error ? "error" : recovery ? "recovery" : dirty ? "dirty" : "saved";
  return <LocaleDirectionProvider dir={dir}><section dir={dir} className={classes("pk-document-editor", className)} aria-label={title} data-mode={mode} data-save-state={saveState}>
    <header className="pk-document-editor-header">
      <div className="pk-document-editor-identity"><span className="pk-document-editor-file-icon" aria-hidden="true"><FileTextIcon /></span><div><h3>{title}</h3><p id={statusId} role="status" className="pk-document-editor-save-status" data-state={saveState}><span aria-hidden="true">{pending ? <Spinner size="sm" aria-hidden="true" /> : error ? <CircleAlertIcon size="sm" /> : dirty || recovery ? <ClockIcon size="sm" /> : <CircleCheckIcon size="sm" />}</span>{pending ? labels.saving : error ? labels.notSaved : recovery ? labels.draftAvailable : dirty ? labels.unsaved : labels.saved}</p></div></div>
      <div className="pk-document-editor-actions" hidden={readOnly || Boolean(recovery) || mode === "preview" && !dirty && !pending}><Button variant="ghost" size="sm" disabled={!dirty || pending || readOnly || Boolean(recovery)} onClick={() => setDiscardOpen(true)}>{labels.discardChanges}</Button><Button size="sm" variant={dirty || pending ? "primary" : "outline"} startIcon={<SaveIcon size="sm" />} loading={pending} disabled={!dirty || readOnly || Boolean(recovery)} onClick={() => { void save(); }}>{error ? labels.retrySave : labels.save}</Button></div>
    </header>
    {error ? <p role="alert" className="pk-document-editor-notice" data-tone="danger"><CircleAlertIcon size="sm" aria-hidden="true" /><span>{errorText}</span></p> : null}
    {storageError ? <p role="status" className="pk-document-editor-notice" data-tone="warning"><CircleAlertIcon size="sm" aria-hidden="true" /><span>{labels.storageUnavailable}</span></p> : null}
    {recovery ? <div className="pk-document-editor-recovery" role="status"><span className="pk-document-editor-recovery-icon" aria-hidden="true"><ClockIcon /></span><div className="pk-document-editor-recovery-copy"><strong>{labels.recoveryTitle}</strong><p>{labels.recoveryDescription(recovery.base !== initialValue)}</p></div><div className="pk-document-editor-recovery-actions"><Button size="sm" disabled={readOnly} onClick={() => { if (documentRichTextIssues(recovery.markdown).length) setMode("source"); change(recovery.markdown, true); setRecovery(null); }}>{labels.restoreDraft}</Button><Button size="sm" variant="outline" onClick={() => { setRecovery(null); if (draftKey) try { localStorage.removeItem(draftKey); } catch { setStorageError(true); } }}>{labels.discardDraft}</Button></div></div> : null}
    <div className="pk-document-editor-body">
      <div className="pk-document-editor-modebar"><div className="pk-document-editor-modes" role="group" aria-label={labels.editorMode}>{(["rich", "source", "preview"] as const).map(value => <Button key={value} variant="ghost" size="sm" aria-pressed={mode === value} disabled={value === "rich" && richWarnings.length > 0} startIcon={value === "rich" ? <TypeIcon size="sm" /> : value === "source" ? <CodeXmlIcon size="sm" /> : <EyeIcon size="sm" />} onClick={() => setMode(value)}>{value === "rich" ? labels.rich : value === "source" ? labels.markdown : labels.preview}</Button>)}</div><span className="pk-document-editor-autosave">{readOnly ? labels.readOnly : mode === "preview" ? labels.readingPreview : error || recovery ? labels.autosavePaused : labels.autosaveOn}</span></div>
      {richWarnings.length ? <p className="pk-document-editor-format-note">{labels.unsupportedFeatures(richWarnings.map(issue => labels.featureName(issue) || defaultLabels.featureName(issue)))}</p> : null}
      <div className="pk-document-editor-toolbar" role="group" aria-label={labels.formatting} hidden={readOnly || mode === "preview" || Boolean(recovery)}>
        <div className="pk-document-editor-tool-group" role="group" aria-label={labels.textFormatting}>{([["strong", labels.bold, <BoldIcon size="sm" />], ["em", labels.italic, <Italic className="pk-document-editor-tool-icon" />], ["h2", labels.heading, <HeadingIcon size="sm" />]] as const).map(([kind, label, icon]) => <IconButton key={kind} label={label} disabled={unavailable} onMouseDown={event => event.preventDefault()} onClick={() => format(kind)}>{icon}</IconButton>)}</div>
        <div className="pk-document-editor-tool-group" role="group" aria-label={labels.insertions}>{([["ul", labels.bulletList, <ListIcon size="sm" />], ["ol", labels.numberedList, <ListOrdered className="pk-document-editor-tool-icon" />], ["pre", labels.codeBlock, <CodeXmlIcon size="sm" />]] as const).map(([kind, label, icon]) => <IconButton key={kind} label={label} disabled={unavailable} onMouseDown={event => event.preventDefault()} onClick={() => format(kind)}>{icon}</IconButton>)}<IconButton label={labels.link} disabled={unavailable} onMouseDown={event => event.preventDefault()} onClick={() => { setLink(""); setLinkError(false); setLinkOpen(true); }}><Link2 className="pk-document-editor-tool-icon" /></IconButton></div>
        <div className="pk-document-editor-tool-group pk-document-editor-history" role="group" aria-label={labels.history}><IconButton label={labels.undo} disabled={unavailable || history.current.index === 0} onClick={() => moveHistory(-1)}><Undo2Icon size="sm" /></IconButton><IconButton label={labels.redo} disabled={unavailable || history.current.index >= history.current.entries.length - 1} onClick={() => moveHistory(1)}><Redo2 className="pk-document-editor-tool-icon" /></IconButton></div>
      </div>
      <div className="pk-document-editor-canvas">
    {mode === "rich" ? <div id={editorId} ref={rich} className="pk-document-editor-rich" contentEditable={!readOnly && !recovery} suppressContentEditableWarning role="textbox" aria-label={labels.content} aria-multiline="true" aria-readonly={readOnly || Boolean(recovery)} aria-describedby={statusId} onKeyDown={shortcuts}
      onInput={event => change(serializeDocumentEditor(event.currentTarget))}
      onBeforeInput={event => { const native = event.nativeEvent as InputEvent; if (native.inputType === "historyUndo" || native.inputType === "historyRedo") { event.preventDefault(); moveHistory(native.inputType === "historyUndo" ? -1 : 1); } }}
      onPaste={event => { event.preventDefault(); if (!unavailable) insertPlainText(event.clipboardData.getData("text/plain")); }}
      onDrop={event => { event.preventDefault(); }}
      onClick={event => { if ((event.target as Element).closest("a")) event.preventDefault(); }} />
      : mode === "source" ? <Textarea ref={source} aria-label={labels.source} aria-describedby={statusId} className="pk-document-editor-source" value={markdown} readOnly={readOnly || Boolean(recovery)} onChange={event => change(event.target.value)} onKeyDown={shortcuts} rows={16} />
      : <ChatMarkdown className="pk-document-editor-preview" content={markdown} />}
      </div>
      <footer className="pk-document-editor-footer"><span className="pk-document-editor-count">{labels.characterCount(<strong>{formatNumber(markdown.length)}</strong>, markdown.length)}</span><span>{readOnly ? labels.readOnly : mode === "preview" ? labels.readOnlyPreview : mode === "source" ? labels.source : labels.rich}</span></footer>
    </div>
    <Dialog open={linkOpen} onOpenChange={setLinkOpen}><DialogContent onCloseAutoFocus={event => { event.preventDefault(); if (mode === "rich") rich.current?.focus(); else source.current?.focus(); }}><DialogTitle>{labels.addLink}</DialogTitle><DialogDescription>{labels.linkDescription}</DialogDescription><form onSubmit={event => { event.preventDefault(); const href = safeDocumentLink(link); if (!href) { setLinkError(true); return; } format("a", href); setLinkOpen(false); }}><TextField label={labels.linkAddress} value={link} onChange={event => setLink(event.target.value)} error={linkError ? labels.invalidLink : undefined} autoFocus /><DialogFooter><Button variant="outline" onClick={() => setLinkOpen(false)}>{labels.cancel}</Button><Button type="submit">{labels.insertLink}</Button></DialogFooter></form></DialogContent></Dialog>
    <Dialog open={discardOpen} onOpenChange={setDiscardOpen}><DialogContent><DialogTitle>{labels.discardTitle}</DialogTitle><DialogDescription>{labels.discardDescription}</DialogDescription><DialogFooter><Button variant="outline" onClick={() => setDiscardOpen(false)}>{labels.keepEditing}</Button><Button variant="destructive" onClick={() => { change(saved, true); setDiscardOpen(false); }}>{labels.discardChanges}</Button></DialogFooter></DialogContent></Dialog>
  </section></LocaleDirectionProvider>;
}
