"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "./button.js";
import { classes } from "./classes.js";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./dialog.js";
import { ActionMessage, Spinner } from "./feedback.js";
import { SearchField } from "./form-controls.js";
import { Kbd } from "./foundations.js";
import { ArrowRightIcon, SearchIcon } from "./icons.js";
import { formatNumber } from "./formatting-utils.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";

export interface CommandPaletteLabels {
  title: string; description: string; search: string; empty: string; loading: string; retry: string; results: string; defaultGroup: string;
  unavailable: string; failedTitle: string; failed: string; count: (count: number, locale: string) => string;
  move: string; open: string; close: string; enterKey: string; escapeKey: string;
}
declare module "./localization.js" { interface KitMessageCatalog { commandPalette: CommandPaletteLabels } }
const defaultLabels: CommandPaletteLabels = {
  title: "Search and commands", description: "Find a destination or choose an action.", search: "Search commands", empty: "No results. Try another search.", loading: "Searching…", retry: "Try again", results: "Search results", defaultGroup: "Commands",
  unavailable: "Search unavailable", failedTitle: "Search could not be completed", failed: "Search could not be completed.", count: (count, locale) => `${formatNumber(count, { locale })} ${count === 1 ? "result" : "results"}`,
  move: "Move", open: "Open", close: "Close", enterKey: "Enter", escapeKey: "Esc",
};

interface CommandItemContent {
  id: string;
  label: string;
  description?: string;
  group?: string;
  keywords?: readonly string[];
  shortcut?: string;
  icon?: ReactNode;
  disabled?: boolean;
}
export type CommandItem = CommandItemContent & (
  | { href: string; onAction?: never; target?: "_self" | "_blank" }
  | { onAction: () => void; href?: never; target?: never }
);
export type CommandSearch = (query: string, context: { signal: AbortSignal }) => Promise<readonly CommandItem[]>;
export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items?: readonly CommandItem[];
  /** Supply a stable callback. Remote results are already filtered by the host. */
  search?: CommandSearch;
  query?: string;
  onQueryChange?: (query: string) => void;
  title?: string;
  description?: string;
  searchLabel?: string;
  emptyMessage?: string;
  loadingMessage?: string;
  retryLabel?: string;
  resultsLabel?: string;
  defaultGroupLabel?: string;
  /** Ctrl/Cmd+K ignores editable controls and other open modal dialogs. */
  shortcut?: boolean;
  debounceMs?: number;
  className?: string;
  labels?: Partial<CommandPaletteLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

const emptyItems: readonly CommandItem[] = [];
interface SearchResult { query: string; items: readonly CommandItem[]; status: "loading" | "ready" | "error"; provider?: CommandSearch; error?: string }

/** Search dialog with native links and buttons. Arrow keys supplement ordinary Tab navigation. */
export function CommandPalette({ open, onOpenChange, items = emptyItems, search, query: controlledQuery, onQueryChange,
  title, description, searchLabel, emptyMessage, loadingMessage, retryLabel, resultsLabel, defaultGroupLabel,
  shortcut = true, debounceMs = 150, className, labels: overrides, dir: suppliedDir,
}: CommandPaletteProps) {
  const labels = useComponentLabels("commandPalette", defaultLabels, overrides);
  const { locale } = useLocale();
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const returnTarget = useRef<HTMLElement | null>(null);
  const actionAfterClose = useRef<(() => void) | null>(null);
  const request = useRef<AbortController | null>(null);
  const [localQuery, setLocalQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [remote, setRemote] = useState<SearchResult>({ query: "", items: emptyItems, status: "loading" });
  const query = controlledQuery ?? localQuery;
  const latest = useRef({ open, onOpenChange });
  latest.current = { open, onOpenChange };

  useEffect(() => {
    if (!shortcut) return;
    function keydown(event: globalThis.KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.shiftKey || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      const own = target !== null && content.current?.contains(target);
      if (!own && target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
      // Some modal primitives hide the background without emitting aria-modal.
      const anotherModal = [...document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"]')]
        .some(dialog => dialog !== content.current && dialog.dataset.state !== "closed" && dialog.getClientRects().length > 0);
      if (anotherModal) return;
      event.preventDefault();
      if (!latest.current.open) returnTarget.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      latest.current.onOpenChange(!latest.current.open);
    }
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, [shortcut]);

  useEffect(() => {
    request.current?.abort();
    if (!open || !search) { setRemote({ query, items: emptyItems, status: "loading" }); return; }
    const controller = new AbortController();
    request.current = controller;
    setRemote({ query, items: emptyItems, status: "loading", provider: search });
    const timer = window.setTimeout(() => {
      void Promise.resolve().then(() => search(query, { signal: controller.signal })).then(found => {
        if (!controller.signal.aborted && request.current === controller) setRemote({ query, items: found, status: "ready", provider: search });
      }, (error: unknown) => {
        if (!controller.signal.aborted && request.current === controller) setRemote({ query, items: emptyItems, status: "error", provider: search, ...(error instanceof Error && error.message.trim() ? { error: error.message } : {}) });
      });
    }, Math.max(0, debounceMs));
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [open, query, search, attempt, debounceMs]);

  const localResults = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(locale);
    return items.filter(item => [item.label, item.description, ...(item.keywords ?? [])].filter(Boolean).join(" ").toLocaleLowerCase(locale).includes(needle));
  }, [items, query, locale]);
  const status = search ? remote.query === query && remote.provider === search ? remote.status : "loading" : "ready";
  const visible = status === "ready" ? search ? remote.items : localResults : emptyItems;
  const groups = new Map<string, { label: string; commands: CommandItem[] }>();
  for (const item of visible) {
    const key = item.group === undefined ? "default" : JSON.stringify(["host", item.group]);
    groups.set(key, { label: item.group ?? defaultGroupLabel ?? labels.defaultGroup, commands: [...(groups.get(key)?.commands ?? []), item] });
  }
  function setQuery(value: string) { if (controlledQuery === undefined) setLocalQuery(value); onQueryChange?.(value); }
  function move(event: KeyboardEvent<HTMLElement>) {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const nodes = [...(results.current?.querySelectorAll<HTMLElement>('[data-command-item]:not([aria-disabled="true"]):not(:disabled)') ?? [])];
    const index = nodes.findIndex(node => node === document.activeElement);
    const inInput = event.target === input.current;
    if (event.key === "ArrowDown") {
      event.preventDefault(); (nodes[index + 1] ?? nodes[0])?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (index === 0) input.current?.focus();
      else (nodes[index - 1] ?? nodes.at(-1))?.focus();
    } else if (!inInput && event.key === "Home") { event.preventDefault(); nodes[0]?.focus(); }
    else if (!inInput && event.key === "End") { event.preventDefault(); nodes.at(-1)?.focus(); }
    else if (inInput && event.key === "Enter" && nodes[0]) { event.preventDefault(); nodes[0].click(); }
  }
  return <LocaleDirectionProvider dir={dir}><Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent dir={dir} ref={content} className={classes("pk-command-palette", className)} scroll="body" size="md"
      onOpenAutoFocus={event => { event.preventDefault(); if (document.activeElement instanceof HTMLElement && !content.current?.contains(document.activeElement)) returnTarget.current = document.activeElement; input.current?.focus(); }}
      onCloseAutoFocus={event => {
        event.preventDefault();
        if (latest.current.open) return;
        if (returnTarget.current?.isConnected) returnTarget.current.focus();
        const action = actionAfterClose.current; actionAfterClose.current = null; action?.();
      }}>
      <DialogHeader><DialogTitle>{title ?? labels.title}</DialogTitle><DialogDescription>{description ?? labels.description}</DialogDescription></DialogHeader>
      <div className="pk-command-search" onKeyDown={move}>
        <SearchField ref={input} label={searchLabel ?? labels.search} value={query} onValueChange={setQuery} autoComplete="off" aria-controls={`${id}-results`} />
      </div>
      <DialogBody className="pk-command-body">
        <p className="pk-command-status" role="status" aria-atomic="true">{status === "loading" ? <><Spinner size="sm" aria-hidden="true" />{loadingMessage ?? labels.loading}</> : status === "error" ? labels.unavailable : labels.count(visible.length, locale)}</p>
        <div ref={results} id={`${id}-results`} aria-label={resultsLabel ?? labels.results} aria-busy={status === "loading"} onKeyDown={move}>
          {status === "error" ? <ActionMessage tone="error" heading={labels.failedTitle} actions={<Button size="sm" variant="outline" onClick={() => { input.current?.focus(); setAttempt(value => value + 1); }}>{retryLabel ?? labels.retry}</Button>}>{remote.error ?? (labels.failed.trim() ? labels.failed : defaultLabels.failed)}</ActionMessage> : null}
          {status === "ready" && visible.length === 0 ? <div className="pk-command-empty"><SearchIcon aria-hidden="true" /><p>{emptyMessage ?? labels.empty}</p></div> : null}
          {[...groups].map(([key, { label, commands }], groupIndex) => <section key={key} className="pk-command-group" aria-labelledby={`${id}-group-${groupIndex}`}>
            <h3 id={`${id}-group-${groupIndex}`}>{label}</h3>
            <ul>{commands.map(item => {
              const body = <>{item.icon ? <span className="pk-command-icon" aria-hidden="true">{item.icon}</span> : null}<span className="pk-command-copy"><span className="pk-command-label">{item.label}</span>{item.description ? <span className="pk-command-description">{item.description}</span> : null}</span>{item.shortcut ? <Kbd aria-hidden="true">{item.shortcut}</Kbd> : item.href ? <ArrowRightIcon className="pk-command-link-icon" size="sm" aria-hidden="true" /> : null}</>;
              return <li key={item.id}>{item.href !== undefined ? <a className="pk-command-item" data-command-item="" href={item.disabled ? undefined : item.href} target={item.target} rel={item.target === "_blank" ? "noopener noreferrer" : undefined} aria-disabled={item.disabled || undefined} tabIndex={item.disabled ? -1 : 0} onClick={event => { if (item.disabled) event.preventDefault(); else onOpenChange(false); }}>{body}</a>
                : <button type="button" className="pk-command-item" data-command-item="" disabled={item.disabled} onClick={() => { actionAfterClose.current = item.onAction; onOpenChange(false); }}>{body}</button>}</li>;
            })}</ul>
          </section>)}
        </div>
      </DialogBody>
      <DialogFooter className="pk-command-footer"><span><Kbd>↑</Kbd><Kbd>↓</Kbd> {labels.move}</span><span><Kbd>{labels.enterKey}</Kbd> {labels.open}</span><span><Kbd>{labels.escapeKey}</Kbd> {labels.close}</span></DialogFooter>
    </DialogContent>
  </Dialog></LocaleDirectionProvider>;
}
