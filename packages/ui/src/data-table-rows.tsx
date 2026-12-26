"use client";

import { Fragment, useCallback, useId, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Button } from "./button.js";
import { DataTableCell } from "./data-table-cell.js";
import type { DataTableColumn, DataTableSelection } from "./data-table.js";
import { TableCellProvider } from "./editable-table-cell.js";
import { ChevronDownIcon, ChevronRightIcon } from "./icons.js";
import { Checkbox } from "./selection-controls.js";
import { useComponentLabels } from "./localization.js";
import { defaultTableExpansionLabels, type DataTableExpansion, type DataTableVirtualization } from "./table-expansion.js";
import { useTableWindow } from "./use-table-window.js";
import { TableScrollSnapshot } from "./table-scroll-snapshot.js";

interface TableRow<T extends object> {
  id: string;
  original: T;
  getIsSelected: () => boolean;
  toggleSelected: (selected: boolean) => void;
}
export interface TableRowsHandle { goTo: (index: number) => void }
interface TableRowsProps<T extends object> {
  rows: readonly TableRow<T>[];
  columns: readonly DataTableColumn<T>[];
  firstColumn: DataTableColumn<T> | undefined;
  selection: DataTableSelection<T> | undefined;
  expansion: DataTableExpansion<T> | undefined;
  virtualization: DataTableVirtualization | undefined;
  indexed: boolean;
  scope: string;
  layoutKey: string;
  selectRowLabel: (label: string) => string;
  scroll: RefObject<HTMLDivElement | null>;
  handle: RefObject<TableRowsHandle | null>;
}

export function DataTableRows<T extends object>({ rows, columns, firstColumn, selection, expansion, virtualization, indexed, scope, layoutKey, selectRowLabel, scroll, handle }: TableRowsProps<T>) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<ReadonlyMap<string, string>>(() => new Map());
  const focusRequest = useRef<string | null>(null);
  const nodes = useRef(new Map<string, HTMLTableSectionElement>());
  const items = useMemo(() => rows.map(row => ({ id: row.id, expanded: !!expansion?.expandedIds.includes(row.id) && expansion.canExpand?.(row.original) !== false })), [rows, expansion]);
  const pinnedIds = useMemo(() => [...new Set([...editing.values(), ...(focusedId ? [focusedId] : [])])], [editing, focusedId]);
  const window = useTableWindow({ items, scroll, options: virtualization, pinnedIds, layoutKey });
  const retain = useCallback((rowId: string, cellId: string, active: boolean) => setEditing(previous => {
    if (active ? previous.get(cellId) === rowId : !previous.has(cellId)) return previous;
    const next = new Map(previous);
    if (active) next.set(cellId, rowId); else next.delete(cellId);
    return next;
  }), []);
  useLayoutEffect(() => {
    handle.current = { goTo: index => {
      const row = rows[index];
      if (!row) return;
      focusRequest.current = row.id; setFocusedId(row.id); window.scrollTo(index);
    } };
    return () => { handle.current = null; };
  });
  useLayoutEffect(() => {
    const target = focusRequest.current;
    if (!target) return;
    // New rows measure themselves during this commit. Reveal the target after
    // those measurements update its position, rather than its estimated offset.
    const frame = requestAnimationFrame(() => {
      const row = nodes.current.get(target)?.querySelector<HTMLTableRowElement>("[data-table-record]");
      if (row) {
        focusRequest.current = null;
        row.focus({ preventScroll: true });
        row.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    });
    return () => cancelAnimationFrame(frame);
  });
  let ariaRowIndex = 2;
  const rowIndices = items.map(item => { const index = ariaRowIndex; ariaRowIndex += item.expanded ? 2 : 1; return index; });
  const columnCount = columns.length + (selection ? 1 : 0) + (expansion ? 1 : 0);
  function gap(from: number, to: number) {
    const height = window.offsets[to]! - window.offsets[from]!;
    return height > 0 ? <tbody key={`gap-${from}`} aria-hidden="true" className="pk-table-spacer"><tr><td colSpan={columnCount} style={{ height }} /></tr></tbody> : null;
  }
  return <TableScrollSnapshot scroll={scroll} enabled={virtualization !== undefined}>
    {window.indices.map((index, position) => {
      const row = rows[index]!;
      const previous = position === 0 ? 0 : window.indices[position - 1]! + 1;
      return <Fragment key={row.id}>
        {gap(previous, index)}
        <TableRowGroup row={row} columns={columns} firstColumn={firstColumn} selection={selection} expansion={expansion} selectRowLabel={selectRowLabel}
          expanded={items[index]!.expanded} scope={scope} index={indexed ? rowIndices[index] : undefined} columnCount={columnCount}
          measure={window.measure} nodes={nodes} retain={retain} onFocus={() => setFocusedId(row.id)} onBlur={() => setFocusedId(current => current === row.id ? null : current)} />
      </Fragment>;
    })}
    {gap(window.indices.length ? window.indices[window.indices.length - 1]! + 1 : 0, rows.length)}
  </TableScrollSnapshot>;
}

interface RowGroupProps<T extends object> extends Pick<TableRowsProps<T>, "columns" | "firstColumn" | "selection" | "expansion" | "scope" | "selectRowLabel"> {
  row: TableRow<T>;
  expanded: boolean;
  index: number | undefined;
  columnCount: number;
  measure: (key: string, height: number) => void;
  nodes: RefObject<Map<string, HTMLTableSectionElement>>;
  retain: (rowId: string, cellId: string, editing: boolean) => void;
  onFocus: () => void;
  onBlur: () => void;
}
function TableRowGroup<T extends object>({ row, columns, firstColumn, selection, expansion, expanded, scope, index, selectRowLabel, columnCount, measure, nodes, retain, onFocus, onBlur }: RowGroupProps<T>) {
  const labels = useComponentLabels("tableExpansion", defaultTableExpansionLabels);
  const id = useId();
  const group = useRef<HTMLTableSectionElement>(null);
  const details = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const focusInDetails = useRef(false);
  const label = expansion?.getRowLabel?.(row.original) ?? String(firstColumn?.accessor(row.original) ?? row.id);
  useLayoutEffect(() => {
    const node = group.current;
    if (!node) return;
    nodes.current.set(row.id, node);
    const update = () => measure(JSON.stringify([row.id, expanded]), node.getBoundingClientRect().height);
    update(); const observer = new ResizeObserver(update); observer.observe(node);
    return () => { observer.disconnect(); nodes.current.delete(row.id); };
  }, [row.id, expanded, nodes, measure]);
  useLayoutEffect(() => {
    if (!expanded && focusInDetails.current) {
      focusInDetails.current = false;
      if (group.current?.ownerDocument.activeElement === group.current?.ownerDocument.body) toggle.current?.focus();
    }
  }, [expanded]);
  function collapse() {
    if (details.current?.contains(details.current.ownerDocument.activeElement)) toggle.current?.focus();
    expansion?.onExpandedChange(expansion.expandedIds.filter(value => value !== row.id));
  }
  return <tbody ref={group} data-table-row-group={row.id} onFocusCapture={onFocus} onBlurCapture={event => {
    if (event.relatedTarget !== null && !event.currentTarget.contains(event.relatedTarget)) onBlur();
  }}>
    <TableCellProvider value={{ rowId: row.id, scope, retain: (cellId, active) => retain(row.id, cellId, active) }}>
      <tr data-table-record={row.id} tabIndex={-1} aria-rowindex={index} data-selected={row.getIsSelected() || undefined}>
        {expansion ? <td className="pk-data-table-expansion">
          {expansion.canExpand?.(row.original) !== false ? <Button ref={toggle} type="button" variant="ghost" size="sm" shape="icon" aria-expanded={expanded} aria-controls={expanded ? id : undefined}
            aria-label={expansion.toggleLabel?.(label, expanded) ?? labels.toggle(label, expanded)}
            onClick={() => expanded ? collapse() : expansion.onExpandedChange([...new Set([...expansion.expandedIds, row.id])])}>
            {expanded ? <ChevronDownIcon size="sm" /> : <ChevronRightIcon size="sm" />}
          </Button> : null}
        </td> : null}
        {selection ? <td className="pk-data-table-selection"><Checkbox className="pk-data-table-checkbox" aria-label={selectRowLabel(selection.getRowLabel?.(row.original) ?? String(firstColumn?.accessor(row.original) ?? row.id))} checked={row.getIsSelected()} onCheckedChange={checked => row.toggleSelected(checked === true)} /></td> : null}
        {columns.map(column => <td key={column.id} data-align={column.align ?? "start"}>{column.cell ? <div className="pk-data-table-cell" data-overflow="custom">{column.cell(row.original)}</div> : <DataTableCell value={column.accessor(row.original)} overflow={column.overflow ?? "truncate"} />}</td>)}
      </tr>
      {expanded && expansion ? <tr className="pk-table-detail-row" aria-rowindex={index !== undefined ? index + 1 : undefined}><td colSpan={columnCount}>
        <div ref={details} id={id} role="region" aria-label={expansion.detailsLabel?.(label) ?? labels.details(label)} className="pk-table-details"
          onFocusCapture={() => { focusInDetails.current = true; }} onBlurCapture={event => {
            if (event.relatedTarget !== null && !event.currentTarget.contains(event.relatedTarget)) focusInDetails.current = false;
          }}>{expansion.renderDetails(row.original, { collapse })}</div>
      </td></tr> : null}
    </TableCellProvider>
  </tbody>;
}
