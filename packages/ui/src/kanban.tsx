"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Button } from "./button.js";
import { Input, Label } from "./field.js";
import { Badge } from "./feedback.js";
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon, ArrowUpDownIcon, ChevronDownIcon, CircleAlertIcon, KeyboardIcon, SearchIcon } from "./icons.js";
import { classes } from "./classes.js";
import { KanbanIssueError, kanbanIssueMessage, applyKanbanMove, validateKanbanColumns, type KanbanIssueCode, type KanbanColumn, type KanbanItem, type KanbanMove } from "./kanban-model.js";

export { KanbanIssueError, kanbanIssueMessage, applyKanbanMove, validateKanbanColumns } from "./kanban-model.js";
export type { KanbanIssueCode, KanbanColumn, KanbanItem, KanbanMove } from "./kanban-model.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection, type KitDirection } from "./localization.js";

export interface KanbanLabels {
  summary: (items: number, columns: number, layout: "board" | "list", locale: string) => string;
  filter: string; filterPlaceholder: string; clearFilter: string; help: string; handleHint: string;
  filterSummary: (matches: number, total: number, query: string, locale: string) => string;
  moveItem: (title: string) => string; moveUp: (title: string) => string; moveDown: (title: string) => string;
  up: string; down: string; moveControls: string; moveColumn: (title: string, direction: "left" | "right") => string;
  destination: (title: string) => string; drop: (column: string, position: number, locale: string) => string;
  emptyMatching: string; emptyList: string; emptyBoard: string; emptyListHint: string; emptyBoardHint: string;
  emptyColumns: string; emptyColumnsHint: string; listColumn: string;
  saving: string; saved: string; cancelled: string; displayFailed: string; moveFailed: string;
  moveIssue: (code: KanbanIssueCode) => string; saveFailed: (hostMessage: string | null) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { kanban: KanbanLabels } }
const count = (value: number, locale: string) => new Intl.NumberFormat(locale, { useGrouping: false }).format(value);
const defaultLabels: KanbanLabels = {
  summary: (items, columns, layout, locale) => `${count(items, locale)} ${layout === "list" ? "items" : `cards across ${count(columns, locale)} columns`}`,
  filter: "Filter cards", filterPlaceholder: "Filter cards…", clearFilter: "Clear filter",
  help: "Drag by the handle, use Alt + arrow keys, or use the move controls.", handleHint: "Drag to move, or use Alt + arrow keys",
  filterSummary: (matches, total, query, locale) => `${matches ? `${count(matches, locale)} of ${count(total, locale)} cards match` : "No cards match"} “${query}”`,
  moveItem: title => `Move ${title}`, moveUp: title => `Move ${title} up`, moveDown: title => `Move ${title} down`,
  up: "Move up", down: "Move down", moveControls: "Move", moveColumn: (title, direction) => `Move ${title} column ${direction}`,
  destination: title => `Column for ${title}`, drop: (column, position, locale) => `Move to ${column}, position ${count(position, locale)}.`,
  emptyMatching: "No matching cards in this column.", emptyList: "No items yet.", emptyBoard: "No cards here yet.",
  emptyListHint: "Add items to start organizing your list.", emptyBoardHint: "Drop a card here or choose this column from a card’s move controls.",
  emptyColumns: "No columns have been added.", emptyColumnsHint: "Add columns to start organizing cards.", listColumn: "Items",
  saving: "Saving order…", saved: "Order saved.", cancelled: "Move cancelled.",
  displayFailed: "Order saved, but the application could not update its display. Reload to see the saved order.",
  moveFailed: "The move could not be applied.", moveIssue: kanbanIssueMessage,
  saveFailed: message => `${message ?? "The order could not be saved."} The previous order was restored.`,
};
type BoardError = { kind: "move"; code: KanbanIssueCode | null } | { kind: "display" } | { kind: "save"; message: string | null };

export interface KanbanSaveContext { signal: AbortSignal; move: KanbanMove }
export interface KanbanBoardProps {
  title: string;
  /** Initial data. Change the React key when switching boards or replacing a server snapshot. */
  defaultColumns: readonly KanbanColumn[];
  /** Resolve only when the order is saved; reject to restore the previous order. */
  onSave: (columns: readonly KanbanColumn[], context: KanbanSaveContext) => Promise<void>;
  onChange?: (columns: readonly KanbanColumn[]) => void;
  renderItem?: (item: KanbanItem) => ReactNode;
  filterable?: boolean;
  reorderColumns?: boolean;
  className?: string;
  locale?: string;
  dir?: KitDirection;
  labels?: Partial<KanbanLabels>;
  /** A single-column list shares card ordering, pointer support and persistence. */
  layout?: "board" | "list";
}
interface DragState { itemId: string; columnId: string; index: number; pointerId: number; startX: number; startY: number; moved: boolean; overBoard: boolean }

export function KanbanBoard({ title, defaultColumns, onSave, onChange, renderItem, filterable = true, reorderColumns = true, className, layout = "board", locale: suppliedLocale, dir: suppliedDirection, labels: overrides }: KanbanBoardProps) {
  const configuration = useLocale();
  const inheritedDirection = useLocaleDirection();
  const locale = suppliedLocale ?? configuration.locale;
  const dir = suppliedDirection ?? inheritedDirection;
  const labels = useComponentLabels("kanban", defaultLabels, overrides);
  const [renderedDirection, setRenderedDirection] = useState<KitDirection>(dir ?? "ltr");
  const [columns, setColumns] = useState(() => { validateKanbanColumns(defaultColumns); return defaultColumns; });
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<BoardError | null>(null);
  const [announcement, setAnnouncement] = useState<"saving" | "saved" | "cancelled" | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const root = useRef<HTMLElement>(null);
  const filterRef = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const focusItem = useRef<string | null>(null);
  const latest = useRef(columns);
  latest.current = columns;
  const id = useId();
  useEffect(() => () => { request.current?.abort(); }, []);
  useLayoutEffect(() => {
    if (root.current) setRenderedDirection(getComputedStyle(root.current).direction === "rtl" ? "rtl" : "ltr");
  });
  useLayoutEffect(() => {
    if (!focusItem.current) return;
    const control = Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-kanban-handle]") ?? []).find(node => node.dataset.kanbanHandle === focusItem.current);
    control?.focus({ preventScroll: true });
    focusItem.current = null;
  }, [columns]);

  async function save(move: KanbanMove) {
    if (request.current) return;
    const before = latest.current;
    let next: readonly KanbanColumn[];
    try { next = applyKanbanMove(before, move); }
    catch (cause) { setError({ kind: "move", code: cause instanceof KanbanIssueError ? cause.code : null }); return; }
    if (JSON.stringify(before.map(column => [column.id, column.items.map(item => item.id)])) === JSON.stringify(next.map(column => [column.id, column.items.map(item => item.id)]))) return;
    const controller = new AbortController();
    request.current = controller;
    focusItem.current = move.kind === "item" ? move.itemId : null;
    latest.current = next;
    setColumns(next);
    setPending(true);
    setError(null);
    setAnnouncement("saving");
    try {
      await onSave(next, { signal: controller.signal, move });
      if (controller.signal.aborted) return;
      setAnnouncement("saved");
      try { onChange?.(next); }
      catch { setError({ kind: "display" }); }
    } catch (cause) {
      if (controller.signal.aborted) return;
      latest.current = before;
      focusItem.current = move.kind === "item" ? move.itemId : null;
      setColumns(before);
      setError({ kind: "save", message: cause instanceof Error ? cause.message : null });
      setAnnouncement(null);
    } finally {
      if (!controller.signal.aborted) { request.current = null; setPending(false); }
    }
  }
  function startDrag(event: PointerEvent<HTMLButtonElement>, item: KanbanItem, column: KanbanColumn, index: number) {
    if (request.current || event.button !== 0 || !event.isPrimary) return;
    const next = { itemId: item.id, columnId: column.id, index, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false, overBoard: true };
    dragRef.current = next;
    setDrag(next);
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function dragOver(event: PointerEvent<HTMLButtonElement>) {
    const active = dragRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const moved = active.moved || Math.hypot(event.clientX - active.startX, event.clientY - active.startY) > 5;
    if (!moved) return;
    const hit = event.currentTarget.ownerDocument.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-kanban-drop]");
    if (!hit || !root.current?.contains(hit)) { const next = { ...active, moved, overBoard: false }; dragRef.current = next; setDrag(next); return; }
    const columnId = hit.dataset.kanbanDrop ?? "";
    const destination = latest.current.find(column => column.id === columnId);
    if (!destination) return;
    const targetId = hit.dataset.kanbanBefore;
    const remaining = destination.items.filter(item => item.id !== active.itemId);
    let index = targetId ? remaining.findIndex(item => item.id === targetId) : remaining.length;
    if (index < 0) return;
    if (targetId && event.clientY > hit.getBoundingClientRect().top + hit.getBoundingClientRect().height / 2) index += 1;
    const next = { ...active, columnId, index, moved, overBoard: true };
    dragRef.current = next;
    setDrag(next);
  }
  function endDrag(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const active = dragRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDrag(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    const hit = event.currentTarget.ownerDocument.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-kanban-drop]");
    if (!cancelled && active.moved && hit && root.current?.contains(hit)) void save({ kind: "item", itemId: active.itemId, columnId: active.columnId, index: active.index });
  }
  function keyboardMove(event: KeyboardEvent<HTMLButtonElement>, item: KanbanItem, columnIndex: number, itemIndex: number) {
    if (event.key === "Escape" && dragRef.current) { dragRef.current = null; setDrag(null); setAnnouncement("cancelled"); return; }
    if (!event.altKey || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const direction = root.current ? getComputedStyle(root.current).direction : renderedDirection;
    const increment = direction === "rtl" ? -1 : 1;
    const destination = columns[columnIndex + (event.key === "ArrowLeft" ? -increment : event.key === "ArrowRight" ? increment : 0)];
    if (!destination) return;
    const index = event.key === "ArrowUp" ? itemIndex - 1 : event.key === "ArrowDown" ? itemIndex + 1 : destination.items.length;
    if (index < 0 || index >= destination.items.length && (event.key === "ArrowUp" || event.key === "ArrowDown")) return;
    void save({ kind: "item", itemId: item.id, columnId: destination.id, index });
  }
  const search = query.trim().toLocaleLowerCase(locale);
  const matches = (item: KanbanItem) => !search || [item.title, item.description, ...(item.tags ?? [])].join(" ").toLocaleLowerCase(locale).includes(search);
  const itemCount = columns.reduce((total, column) => total + column.items.length, 0);
  const matchCount = columns.reduce((total, column) => total + column.items.filter(matches).length, 0);
  function clearFilter() { setQuery(""); filterRef.current?.focus(); }
  const errorMessage = !error ? "" : error.kind === "display" ? labels.displayFailed : error.kind === "save" ? labels.saveFailed(error.message)
    : error.code ? labels.moveIssue(error.code) : labels.moveFailed;
  const displayedColumns = layout === "list" ? columns.map(column => ({ ...column, title: labels.listColumn })) : columns;
  const previousDirection = renderedDirection === "rtl" ? "right" : "left";
  const nextDirection = renderedDirection === "rtl" ? "left" : "right";
  return <LocaleDirectionProvider dir={dir}><section ref={root} dir={dir} className={classes("pk-kanban", className)} data-layout={layout} aria-label={title}>
    <header className="pk-kanban-header"><div className="pk-kanban-title"><h2>{title}</h2><p>{labels.summary(itemCount, columns.length, layout, locale)}</p></div>{filterable && <div className="pk-kanban-filter"><Label htmlFor={`${id}-filter`} className="pk-visually-hidden">{labels.filter}</Label><Input ref={filterRef} id={`${id}-filter`} value={query} placeholder={labels.filterPlaceholder} startAdornment={<SearchIcon size="sm" />} onChange={event => setQuery(event.target.value)} type="search" /></div>}</header>
    <div className="pk-kanban-utility"><p id={`${id}-help`} className="pk-kanban-help"><KeyboardIcon size="sm" aria-hidden="true" /><span>{labels.help}</span></p><p role="status" aria-live="polite" className="pk-kanban-status" data-pending={pending || drag?.moved || undefined}>{drag?.moved ? drag.overBoard ? labels.drop(displayedColumns.find(column => column.id === drag.columnId)?.title ?? "", drag.index + 1, locale) : "" : announcement ? labels[announcement] : ""}</p></div>
    {search && <div className="pk-kanban-filter-summary"><p>{labels.filterSummary(matchCount, itemCount, query.trim(), locale)}</p><Button size="sm" variant="ghost" onClick={clearFilter}>{labels.clearFilter}</Button></div>}
    {error && <div role="alert" className="pk-kanban-error"><CircleAlertIcon aria-hidden="true" /><p>{errorMessage}</p></div>}
    <div className="pk-kanban-columns" aria-busy={pending}>
      {displayedColumns.map((column, columnIndex) => {
        const dropActive = drag?.moved && drag.overBoard && drag.columnId === column.id;
        const remaining = column.items.filter(item => item.id !== drag?.itemId);
        const beforeId = dropActive ? remaining[drag.index]?.id : undefined;
        return <section className="pk-kanban-column" key={column.id} aria-label={column.title} data-kanban-drop={column.id} data-drop-active={dropActive || undefined}>
        <header><h3>{column.title} <Badge size="sm">{search ? `${count(column.items.filter(matches).length, locale)}/${count(column.items.length, locale)}` : count(column.items.length, locale)}</Badge></h3>{reorderColumns && columns.length > 1 && <div className="pk-kanban-column-actions">
          <Button size="xs" variant="ghost" disabled={pending || columnIndex === 0} title={labels.moveColumn(column.title, previousDirection)} aria-label={labels.moveColumn(column.title, previousDirection)} onClick={() => void save({ kind: "column", columnId: column.id, index: columnIndex - 1 })}>{renderedDirection === "rtl" ? <ArrowRightIcon aria-hidden="true" size="sm" /> : <ArrowLeftIcon aria-hidden="true" size="sm" />}</Button>
          <Button size="xs" variant="ghost" disabled={pending || columnIndex === columns.length - 1} title={labels.moveColumn(column.title, nextDirection)} aria-label={labels.moveColumn(column.title, nextDirection)} onClick={() => void save({ kind: "column", columnId: column.id, index: columnIndex + 1 })}>{renderedDirection === "rtl" ? <ArrowLeftIcon aria-hidden="true" size="sm" /> : <ArrowRightIcon aria-hidden="true" size="sm" />}</Button>
        </div>}</header>
        <ol className="pk-kanban-items" data-drop-end={dropActive && remaining.length > 0 && drag.index >= remaining.length || undefined}>
          {column.items.filter(matches).map(item => {
            const itemIndex = column.items.findIndex(value => value.id === item.id);
            const MoveContainer = layout === "board" ? "details" : "div";
            return <li className="pk-kanban-card" key={item.id} data-kanban-drop={column.id} data-kanban-before={item.id} data-drop-before={beforeId === item.id || undefined} data-dragging={drag?.itemId === item.id && drag.moved || undefined}>
              <div className="pk-kanban-card-heading"><button className="pk-kanban-handle" type="button" data-kanban-handle={item.id} title={labels.handleHint} aria-label={labels.moveItem(item.title)} aria-describedby={`${id}-help`} aria-disabled={pending} onPointerDown={event => startDrag(event, item, column, itemIndex)} onPointerMove={dragOver} onPointerUp={event => endDrag(event)} onPointerCancel={event => endDrag(event, true)} onLostPointerCapture={() => { dragRef.current = null; setDrag(null); }} onKeyDown={event => keyboardMove(event, item, columnIndex, itemIndex)}><ArrowUpDownIcon size="sm" aria-hidden="true" /></button><h4>{layout === "list" && <span className="pk-kanban-item-position" aria-hidden="true">{count(itemIndex + 1, locale)}</span>}{item.title}</h4></div>
              <div className="pk-kanban-card-content">{renderItem ? renderItem(item) : <>{item.description && <p>{item.description}</p>}{item.content}{item.tags && <div className="pk-kanban-tags">{item.tags.map(tag => <Badge key={tag} size="sm">{tag}</Badge>)}</div>}</>}</div>
              <MoveContainer className="pk-kanban-card-actions">
                {layout === "board" && <summary title={labels.moveItem(item.title)}>{labels.moveControls}<ChevronDownIcon size="sm" /></summary>}
              <div className="pk-kanban-move-controls">
                <div className="pk-kanban-order-actions"><Button size="sm" shape="icon" variant="ghost" title={labels.up} disabled={pending || itemIndex === 0} aria-label={labels.moveUp(item.title)} onClick={() => void save({ kind: "item", itemId: item.id, columnId: column.id, index: itemIndex - 1 })}><ArrowUpIcon aria-hidden="true" size="sm" /></Button>
                <Button size="sm" shape="icon" variant="ghost" title={labels.down} disabled={pending || itemIndex === column.items.length - 1} aria-label={labels.moveDown(item.title)} onClick={() => void save({ kind: "item", itemId: item.id, columnId: column.id, index: itemIndex + 1 })}><ArrowDownIcon aria-hidden="true" size="sm" /></Button></div>
                {columns.length > 1 && <label className="pk-kanban-destination"><span className="pk-visually-hidden">{labels.destination(item.title)}</span><select className="pk-select" value={column.id} disabled={pending} onChange={event => { const target = columns.find(value => value.id === event.target.value); if (target) void save({ kind: "item", itemId: item.id, columnId: target.id, index: target.items.length }); }}>{columns.map(value => <option key={value.id} value={value.id}>{value.title}</option>)}</select></label>}
              </div>
              </MoveContainer>
            </li>;
          })}
        </ol>
        {!column.items.some(matches) && <div className="pk-kanban-empty"><span aria-hidden="true">{search ? <SearchIcon /> : <ArrowUpDownIcon />}</span><p>{search ? labels.emptyMatching : layout === "list" ? labels.emptyList : labels.emptyBoard}</p>{!search && <small>{layout === "list" ? labels.emptyListHint : labels.emptyBoardHint}</small>}</div>}
      </section>; })}
    </div>
    {columns.length === 0 && <div className="pk-kanban-empty"><p>{labels.emptyColumns}</p><small>{labels.emptyColumnsHint}</small></div>}
  </section></LocaleDirectionProvider>;
}
