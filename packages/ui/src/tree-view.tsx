"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "./button.js";
import { classes } from "./classes.js";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "./dialog.js";
import { ChevronDownIcon, ChevronRightIcon, FileTextIcon, FolderIcon, KeyboardIcon } from "./icons.js";
import { Spinner } from "./feedback.js";
import { FolderOpen } from "lucide-react";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection, useLocaleFormatters } from "./localization.js";

export type TreeValidationIssue = { code: "depth" | "node" | "children" | "root" };
const treeValidationMessages: Record<TreeValidationIssue["code"], string> = {
  depth: "The folder tree is too deeply nested.", node: "Tree items need unique IDs, labels and a supported kind.",
  children: "Only folders may have children.", root: "Tree data must be a list of items.",
};
export class TreeValidationError extends Error {
  constructor(readonly issue: TreeValidationIssue) { super(treeValidationMessages[issue.code]); this.name = "TreeValidationError"; }
}
export interface TreeViewLabels {
  label: string; loading: string; emptyFolder: string; empty: string; keyboardShortcuts: string; keyboardHelp: string;
  loadFailed: string; rightArrow: string; leftArrow: string; validationIssue: (issue: TreeValidationIssue) => string;
  expand: (name: string) => string; collapse: (name: string) => string; retry: (name: string) => string;
  loaded: (name: string, count: number, formattedCount: string) => string; emptyAnnouncement: (name: string) => string;
  loadError: (name: string, error: string, expandKey: string) => string;
}
export interface FolderPickerLabels { choose: string; chosen: (button: string, folder: string) => string; title: string; description: string; cancel: string; useFolder: string }
const defaultTreeLabels: TreeViewLabels = {
  label: "Documents", loading: "Loading…", emptyFolder: "Empty folder", empty: "No folders or documents.", keyboardShortcuts: "Keyboard shortcuts",
  keyboardHelp: "Use arrow keys to browse, Enter to select, and type to find an item.", loadFailed: "The folder could not be loaded.", rightArrow: "Right arrow", leftArrow: "Left arrow",
  validationIssue: issue => treeValidationMessages[issue.code], expand: name => `Expand ${name}`, collapse: name => `Collapse ${name}`, retry: name => `Retry ${name}`,
  loaded: (name, _count, formattedCount) => `${name}: ${formattedCount} items loaded.`, emptyAnnouncement: name => `${name} is empty.`,
  loadError: (name, error, expandKey) => `${name}: ${error} Press ${expandKey} to retry.`,
};
const defaultPickerLabels: FolderPickerLabels = { choose: "Choose folder", chosen: (button, folder) => `${button}: ${folder}`, title: "Choose a folder", description: "Select a destination folder.", cancel: "Cancel", useFolder: "Use folder" };
declare module "./localization.js" { interface KitMessageCatalog { treeView: TreeViewLabels; folderPicker: FolderPickerLabels } }

export interface TreeNode {
  id: string;
  label: string;
  kind: "folder" | "document";
  /** Undefined children on a folder are loaded on first expansion. [] means empty. */
  children?: readonly TreeNode[];
  disabled?: boolean;
}
export interface TreeLoadContext { signal: AbortSignal; scopeKey: string }
export interface TreeViewProps {
  nodes: readonly TreeNode[];
  label?: string;
  /** Change when the account, workspace, permissions or root dataset changes. */
  scopeKey: string;
  selectedId?: string | null;
  onSelect: (node: TreeNode) => void;
  loadChildren?: (node: TreeNode, context: TreeLoadContext) => Promise<readonly TreeNode[]>;
  defaultExpandedIds?: readonly string[];
  foldersOnly?: boolean;
  className?: string;
  labels?: Partial<TreeViewLabels>;
  dir?: "ltr" | "rtl" | "auto";
}
interface VisibleNode { node: TreeNode; parent: string | null; level: number; index: number; count: number }
type TreeFailure = { kind: "validation"; issue: TreeValidationIssue } | { kind: "host"; message: string } | { kind: "load" };
interface LoadState { status: "loading" | "error" | "success"; children?: readonly TreeNode[]; error?: TreeFailure }
type TreeAnnouncement = { kind: "loaded"; name: string; count: number } | { kind: "error"; name: string; error: TreeFailure };
function treeFailure(cause: unknown): TreeFailure { return cause instanceof TreeValidationError ? { kind: "validation", issue: cause.issue } : cause instanceof Error && cause.message.trim() ? { kind: "host", message: cause.message } : { kind: "load" }; }

export function validateTreeNodes(nodes: readonly TreeNode[], existing: ReadonlySet<string> = new Set()): void {
  const ids = new Set(existing);
  function inspect(items: readonly TreeNode[], depth: number) {
    if (depth > 100) throw new TreeValidationError({ code: "depth" });
    if (!Array.isArray(items)) throw new TreeValidationError({ code: "root" });
    for (const node of items) {
      if (!node || typeof node.id !== "string" || !node.id || ids.has(node.id) || typeof node.label !== "string" || !node.label.trim() || !["folder", "document"].includes(node.kind)) throw new TreeValidationError({ code: "node" });
      ids.add(node.id);
      if (node.children) { if (node.kind !== "folder" || !Array.isArray(node.children)) throw new TreeValidationError({ code: "children" }); inspect(node.children, depth + 1); }
    }
  }
  inspect(nodes, 0);
}

export function TreeView(props: TreeViewProps) { return <TreeSession key={props.scopeKey} {...props} />; }
function TreeSession({ nodes, scopeKey, label: suppliedLabel, selectedId, onSelect, loadChildren, defaultExpandedIds = [], foldersOnly = false, className, labels: overrides, dir: suppliedDir }: TreeViewProps) {
  const labels = useComponentLabels("treeView", defaultTreeLabels, overrides);
  const label = suppliedLabel ?? labels.label;
  const { locale } = useLocale();
  const { formatNumber } = useLocaleFormatters();
  const inheritedDir = useLocaleDirection(), dir = suppliedDir ?? inheritedDir;
  const [renderedDirection, setRenderedDirection] = useState<"ltr" | "rtl">(dir === "rtl" ? "rtl" : "ltr");
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set(defaultExpandedIds));
  const [loaded, setLoaded] = useState<ReadonlyMap<string, LoadState>>(() => new Map());
  const [focusId, setFocusId] = useState<string | null>(selectedId ?? null);
  const [announcement, setAnnouncement] = useState<TreeAnnouncement | null>(null);
  const refs = useRef(new Map<string, HTMLLIElement>()), requests = useRef(new Map<string, AbortController>());
  const root = useRef<HTMLUListElement>(null), lastFocused = useRef<string | null>(null);
  const search = useRef({ text: "", time: 0 });
  const treeId = useId();
  const loadedRef = useRef(loaded); loadedRef.current = loaded;
  const nodesRef = useRef(nodes); nodesRef.current = nodes;
  const validationError = useMemo(() => { try { validateTreeNodes(nodes); return null; } catch (cause) { return treeFailure(cause); } }, [nodes]);
  useLayoutEffect(() => {
    const element = root.current, view = element?.ownerDocument.defaultView;
    if (!element || !view) return;
    const refresh = () => setRenderedDirection(view.getComputedStyle(element).direction === "rtl" ? "rtl" : "ltr");
    refresh();
    // Native host direction may change without a locale provider or a new load.
    const observer = new MutationObserver(refresh);
    for (let ancestor: HTMLElement | null = element; ancestor; ancestor = ancestor.parentElement) observer.observe(ancestor, { attributes: true, attributeFilter: ["dir", "style", "class"] });
    view.addEventListener("resize", refresh);
    return () => { observer.disconnect(); view.removeEventListener("resize", refresh); };
  }, [dir, validationError]);
  function failureText(error: TreeFailure) { return error.kind === "host" ? error.message : error.kind === "validation" ? labels.validationIssue(error.issue) || defaultTreeLabels.validationIssue(error.issue) : labels.loadFailed; }
  const announcementText = announcement?.kind === "loaded" ? announcement.count ? labels.loaded(announcement.name, announcement.count, formatNumber(announcement.count)) : labels.emptyAnnouncement(announcement.name)
    : announcement ? labels.loadError(announcement.name, failureText(announcement.error), renderedDirection === "rtl" ? labels.leftArrow : labels.rightArrow) : "";
  function children(node: TreeNode) { return node.children ?? loaded.get(node.id)?.children ?? []; }
  function knownIds() {
    const ids = new Set<string>();
    function visit(items: readonly TreeNode[]) { for (const item of items) { ids.add(item.id); visit(item.children ?? loadedRef.current.get(item.id)?.children ?? []); } }
    visit(nodesRef.current); return ids;
  }
  const visible: VisibleNode[] = [];
  function flatten(items: readonly TreeNode[], parent: string | null, level: number) {
    const filtered = items.filter(node => !foldersOnly || node.kind === "folder");
    filtered.forEach((node, index) => { visible.push({ node, parent, level, index, count: filtered.length }); if (expanded.has(node.id)) flatten(children(node), node.id, level + 1); });
  }
  if (!validationError) flatten(nodes, null, 1);
  const focusable = visible.filter(item => !item.node.disabled);
  const activeId = focusable.some(item => item.node.id === focusId) ? focusId : focusable.find(item => item.node.id === selectedId)?.node.id ?? focusable[0]?.node.id ?? null;
  function focus(id: string | null | undefined) { if (!id) return; setFocusId(id); refs.current.get(id)?.focus(); }
  useLayoutEffect(() => {
    if (!lastFocused.current || visible.some(item => item.node.id === lastFocused.current)) return;
    if (document.activeElement === document.body || root.current?.contains(document.activeElement)) focus(activeId);
    lastFocused.current = activeId;
  });
  useEffect(() => () => { for (const controller of requests.current.values()) controller.abort(); requests.current.clear(); }, []);

  async function load(node: TreeNode) {
    if (!loadChildren || node.children !== undefined || requests.current.has(node.id)) return;
    const controller = new AbortController(); requests.current.set(node.id, controller);
    setLoaded(previous => new Map(previous).set(node.id, { status: "loading" }));
    try {
      const result = await loadChildren(node, { signal: controller.signal, scopeKey });
      if (controller.signal.aborted || requests.current.get(node.id) !== controller || !knownIds().has(node.id)) return;
      validateTreeNodes(result, knownIds());
      const next: LoadState = { status: "success", children: result };
      loadedRef.current = new Map(loadedRef.current).set(node.id, next);
      setLoaded(previous => new Map(previous).set(node.id, next));
      setAnnouncement({ kind: "loaded", name: node.label, count: result.length });
    } catch (cause) {
      if (controller.signal.aborted || requests.current.get(node.id) !== controller) return;
      const error = treeFailure(cause);
      setLoaded(previous => new Map(previous).set(node.id, { status: "error", error }));
      setAnnouncement({ kind: "error", name: node.label, error });
    } finally { if (requests.current.get(node.id) === controller) requests.current.delete(node.id); }
  }
  function expand(node: TreeNode) {
    setExpanded(previous => new Set([...previous, node.id]));
    if (node.children === undefined && loaded.get(node.id)?.status !== "success") void load(node);
  }
  useEffect(() => {
    for (const item of visible) if (expanded.has(item.node.id) && item.node.children === undefined && (!loaded.get(item.node.id) || loaded.get(item.node.id)?.status === "loading" && !requests.current.has(item.node.id))) void load(item.node);
  });
  function collapse(node: TreeNode) { setExpanded(previous => { const next = new Set(previous); next.delete(node.id); return next; }); }
  function keyDown(event: KeyboardEvent<HTMLLIElement>, item: VisibleNode) {
    if (event.target !== event.currentTarget) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const index = focusable.findIndex(value => value.node.id === item.node.id), node = item.node;
    const handled = ["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "Home", "End", "Enter", " ", "*"].includes(event.key);
    if (handled) event.preventDefault();
    event.stopPropagation();
    if (event.key === "ArrowDown") focus(focusable[Math.min(index + 1, focusable.length - 1)]?.node.id);
    else if (event.key === "ArrowUp") focus(focusable[Math.max(index - 1, 0)]?.node.id);
    else if (event.key === "Home") focus(focusable[0]?.node.id);
    else if (event.key === "End") focus(focusable.at(-1)?.node.id);
    else if (event.key === (rtl ? "ArrowLeft" : "ArrowRight") && node.kind === "folder") {
      if (!expanded.has(node.id) || loaded.get(node.id)?.status === "error") expand(node);
      else focus(focusable.find(value => value.parent === node.id)?.node.id);
    } else if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) {
      if (node.kind === "folder" && expanded.has(node.id)) collapse(node);
      else focus(item.parent);
    } else if (event.key === "Enter" || event.key === " ") onSelect(node);
    else if (event.key === "*") for (const sibling of visible.filter(value => value.parent === item.parent && value.node.kind === "folder" && !value.node.disabled)) expand(sibling.node);
    else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const now = Date.now(), character = event.key.toLocaleLowerCase(locale);
      const text = now - search.current.time > 600 ? character : search.current.text + character;
      search.current = { text, time: now };
      const query = [...text].every(value => value === character) ? character : text;
      const after = [...focusable.slice(index + 1), ...focusable.slice(0, index + 1)];
      focus(after.find(value => value.node.label.toLocaleLowerCase(locale).startsWith(query))?.node.id);
    }
  }
  function render(items: readonly TreeNode[], parent: string | null, level: number) {
    const filtered = items.filter(node => !foldersOnly || node.kind === "folder");
    return filtered.map((node, index) => {
      const folder = node.kind === "folder", open = folder && expanded.has(node.id), state = loaded.get(node.id);
      const item: VisibleNode = { node, parent, level, index, count: filtered.length };
      const nested = children(node);
      return <li key={node.id} ref={element => { if (element) refs.current.set(node.id, element); else refs.current.delete(node.id); }} role="treeitem" tabIndex={!node.disabled && activeId === node.id ? 0 : -1} aria-label={node.label} aria-selected={selectedId === node.id} aria-expanded={folder ? open : undefined} aria-disabled={node.disabled || undefined} aria-level={level} aria-posinset={index + 1} aria-setsize={filtered.length} aria-busy={state?.status === "loading" || undefined} className="pk-tree-item" data-direction={renderedDirection} data-node-id={node.id} data-kind={node.kind} data-selected={selectedId === node.id || undefined}
        onFocus={event => { if (event.target === event.currentTarget) { setFocusId(node.id); lastFocused.current = node.id; } }} onKeyDown={event => { if (!node.disabled) keyDown(event, item); }}>
        <div className="pk-tree-row" onClick={event => { event.stopPropagation(); if (!node.disabled) { focus(node.id); onSelect(node); } }} onDoubleClick={() => { if (folder && !node.disabled) { if (open) collapse(node); else expand(node); } }}>
          {folder ? <button type="button" tabIndex={-1} aria-label={open ? labels.collapse(node.label) : labels.expand(node.label)} disabled={node.disabled} className="pk-tree-toggle" onClick={event => { event.stopPropagation(); focus(node.id); if (open) collapse(node); else expand(node); }}>{open ? <ChevronDownIcon size="sm" /> : <ChevronRightIcon size="sm" />}</button> : <span className="pk-tree-toggle" />}
          {folder ? open ? <FolderOpen className="pk-tree-folder-icon" aria-hidden="true" /> : <FolderIcon size="sm" aria-hidden="true" /> : <FileTextIcon size="sm" aria-hidden="true" />}<span className="pk-tree-label">{node.label}</span>{folder && (node.children !== undefined || state?.status === "success") ? <span className="pk-tree-count" aria-hidden="true">{formatNumber(nested.filter(child => !foldersOnly || child.kind === "folder").length)}</span> : null}{state?.status === "loading" ? <span className="pk-tree-loading"><Spinner size="sm" aria-hidden="true" /><span>{labels.loading}</span></span> : null}
        </div>
        {open ? <ul role="group">{render(nested, node.id, level + 1)}{state?.status === "error" ? <li role="none" className="pk-tree-error"><span>{state.error ? failureText(state.error) : labels.loadFailed}</span><Button size="sm" variant="outline" onClick={event => { event.stopPropagation(); focus(node.id); void load(node); }}>{labels.retry(node.label)}</Button></li> : nested.length === 0 && (node.children !== undefined || state?.status === "success") ? <li role="none" className="pk-tree-empty">{labels.emptyFolder}</li> : null}</ul> : null}
      </li>;
    });
  }
  return <LocaleDirectionProvider dir={dir}><div dir={dir} className={classes("pk-tree-view", className)}><div className="pk-tree-heading"><FolderIcon size="sm" aria-hidden="true" /><span>{label}</span></div>
    {validationError ? <p role="alert">{failureText(validationError)}</p> : <ul ref={root} role="tree" aria-label={label} aria-describedby={`${treeId}-help`} className="pk-tree-root" onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) lastFocused.current = null; }}>{render(nodes, null, 1)}</ul>}
    {!validationError && visible.length === 0 ? <p className="pk-tree-empty">{labels.empty}</p> : null}<details className="pk-tree-help"><summary><KeyboardIcon size="sm" aria-hidden="true" />{labels.keyboardShortcuts}<ChevronDownIcon size="sm" aria-hidden="true" /></summary><p className="pk-tree-instructions" id={`${treeId}-help`}>{labels.keyboardHelp}</p></details><p role="status" className="pk-tree-announcement">{announcementText}</p></div></LocaleDirectionProvider>;
}

export interface FolderPickerProps extends Omit<TreeViewProps, "selectedId" | "onSelect" | "foldersOnly"> {
  value?: TreeNode | null;
  onChange: (folder: TreeNode) => void;
  buttonLabel?: string;
  pickerLabels?: Partial<FolderPickerLabels>;
}
export function FolderPicker(props: FolderPickerProps) { return <FolderPickerSession key={props.scopeKey} {...props} />; }
function FolderPickerSession({ value, onChange, buttonLabel: suppliedButtonLabel, pickerLabels: overrides, dir: suppliedDir, ...tree }: FolderPickerProps) {
  const labels = useComponentLabels("folderPicker", defaultPickerLabels, overrides);
  const inheritedDir = useLocaleDirection(), dir = suppliedDir ?? inheritedDir;
  const buttonLabel = suppliedButtonLabel ?? labels.choose;
  const [open, setOpen] = useState(false), [selected, setSelected] = useState<TreeNode | null>(value ?? null);
  return <LocaleDirectionProvider dir={dir}><Dialog open={open} onOpenChange={next => { if (next) setSelected(value ?? null); setOpen(next); }}><DialogTrigger asChild><Button variant="outline" dir={dir}>{value ? labels.chosen(buttonLabel, value.label) : buttonLabel}</Button></DialogTrigger><DialogContent dir={dir}><DialogTitle>{labels.title}</DialogTitle><DialogDescription>{labels.description}</DialogDescription><TreeView {...tree} foldersOnly selectedId={selected?.id ?? null} onSelect={setSelected} /><DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>{labels.cancel}</Button><Button disabled={!selected || selected.kind !== "folder" || selected.disabled} onClick={() => { if (selected && selected.kind === "folder" && !selected.disabled) { onChange(selected); setOpen(false); } }}>{labels.useFolder}</Button></DialogFooter></DialogContent></Dialog></LocaleDirectionProvider>;
}
