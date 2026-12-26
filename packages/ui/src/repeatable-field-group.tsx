"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Button } from "./button.js";
import { classes } from "./classes.js";
import { CircleAlertIcon, PlusIcon, TrashIcon } from "./icons.js";
import { LocaleDirectionProvider, useComponentLabels, useLocaleDirection } from "./localization.js";

export interface RepeatableFieldChange {
  type: "add" | "remove";
  id: string;
  signal: AbortSignal;
}

export interface RepeatableFieldRow<T> {
  item: T;
  index: number;
  id: string;
  /** Stable prefix for this row's input IDs. Append a field name. */
  idPrefix: string;
  /** Associate individual invalid fields with the row error when appropriate. */
  errorId: string | undefined;
  disabled: boolean;
  readOnly: boolean;
}

export interface RepeatableFieldLabels {
  add: string;
  remove: (label: string) => string;
  row: (index: number) => string;
  empty: string;
  pending: string;
  added: (label: string) => string;
  removed: (label: string) => string;
  failed: string;
  cancel: string;
  cancelled: string;
  limit: (maximum: number) => string;
}
declare module "./localization.js" {
  interface KitMessageCatalog { repeatableFieldGroup: RepeatableFieldLabels }
}

export interface RepeatableFieldGroupProps<T> extends Omit<ComponentPropsWithoutRef<"fieldset">, "children" | "onChange"> {
  /** Change when switching the record or workspace owning these rows. */
  contextKey: string;
  legend: ReactNode;
  description?: ReactNode;
  items: readonly T[];
  getItemId: (item: T) => string;
  createItem: () => T;
  /** Commit controlled items before resolving. Return false to reject a change. */
  onItemsChange: (items: readonly T[], change: RepeatableFieldChange) => void | false | Promise<void | false>;
  renderRow: (row: RepeatableFieldRow<T>) => ReactNode;
  getRowLabel?: (item: T, index: number) => string;
  getRowError?: (item: T, index: number) => ReactNode;
  error?: ReactNode;
  minItems?: number;
  maxItems?: number;
  readOnly?: boolean;
  labels?: Partial<RepeatableFieldLabels>;
}

const defaults: RepeatableFieldLabels = {
  add: "Add item", remove: label => `Remove ${label}`, row: index => `Item ${index + 1}`,
  empty: "No items added.", pending: "Updating items…", added: label => `${label} added.`,
  removed: label => `${label} removed.`, failed: "The items could not be updated. Try again.",
  cancel: "Cancel update", cancelled: "Update cancelled.", limit: maximum => `Maximum of ${maximum} items.`,
};

interface RowNotice { kind: "added" | "removed"; index: number; label: string | undefined }
type Notice = RowNotice | { kind: "cancelled" } | null;
interface Mutation {
  controller: AbortController;
  origin: HTMLButtonElement;
  cancelTarget: HTMLButtonElement | null;
  baselineIds: string;
  expectedIds: string;
  targetId: string | undefined;
  notice: RowNotice;
  focusAllowed: boolean;
  release: () => void;
}
interface MutationState { mutation: Mutation; result: "pending" | "accepted" | "failed" | "cancelled" | "abandoned" }

function rowIds<T>(items: readonly T[], getItemId: (item: T) => string): string[] {
  const ids = items.map(getItemId);
  if (ids.some(id => typeof id !== "string" || id.trim() === "") || new Set(ids).size !== ids.length) {
    throw new Error("RepeatableFieldGroup requires unique, nonempty item IDs.");
  }
  return ids;
}

/** A controlled row editor. The containing application owns field values, validation and persistence. */
export function RepeatableFieldGroup<T>({ contextKey, ...props }: RepeatableFieldGroupProps<T>) {
  return <RepeatableFieldGroupContent key={contextKey} {...props} />;
}

function RepeatableFieldGroupContent<T>({
  legend, description, items, getItemId, createItem, onItemsChange, renderRow,
  getRowLabel, getRowError, error, minItems = 0, maxItems, readOnly = false, disabled = false,
  labels: suppliedLabels, className, id, dir, "aria-describedby": describedBy, ...props
}: Omit<RepeatableFieldGroupProps<T>, "contextKey">) {
  const generatedId = useId();
  const groupId = id ?? `pk-repeatable-${generatedId}`;
  const scopeDirection = useLocaleDirection();
  const labels = useComponentLabels("repeatableFieldGroup", defaults, suppliedLabels);
  const ids = rowIds(items, getItemId);
  const signature = JSON.stringify(ids);
  if (!Number.isInteger(minItems) || minItems < 0 || (maxItems !== undefined && (!Number.isInteger(maxItems) || maxItems < minItems))) {
    throw new Error("RepeatableFieldGroup requires nonnegative integer limits with maxItems >= minItems.");
  }
  const [mutationState, setMutationState] = useState<MutationState | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [failed, setFailed] = useState(false);
  const active = useRef<Mutation | null>(null);
  const group = useRef<HTMLFieldSetElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const rows = useRef(new Map<string, HTMLFieldSetElement>());
  const busy = mutationState?.result === "pending";
  const limitReached = maxItems !== undefined && items.length >= maxItems;
  const labelFor = (item: T, index: number) => getRowLabel?.(item, index) ?? labels.row(index);

  const abandon = useCallback(() => {
    const mutation = active.current;
    if (!mutation) return;
    mutation.controller.abort(); mutation.release(); active.current = null;
    mutation.focusAllowed = false;
    setMutationState({ mutation, result: "abandoned" });
  }, []);

  useLayoutEffect(() => () => {
    active.current?.controller.abort();
    active.current?.release();
    active.current = null;
  }, []);

  useLayoutEffect(() => {
    const mutation = active.current;
    if (mutation && (disabled || readOnly || group.current?.matches(":disabled") || (signature !== mutation.baselineIds && signature !== mutation.expectedIds))) abandon();
  }, [disabled, readOnly, signature, abandon]);

  useLayoutEffect(() => {
    if (!mutationState) return;
    const { mutation, result } = mutationState;
    if (result !== "cancelled" && result !== "abandoned" && active.current !== mutation) return;
    if (result === "pending") {
      mutation.cancelTarget = cancelButton.current;
      if (active.current === mutation && mutation.focusAllowed && (document.activeElement === mutation.origin || document.activeElement === document.body)) cancelButton.current?.focus();
      return;
    }
    mutation.release();
    if (active.current === mutation) active.current = null;
    const accepted = result === "accepted" && signature === mutation.expectedIds;
    setNotice(accepted ? mutation.notice : result === "cancelled" ? { kind: "cancelled" } : null);
    setFailed(result === "failed" || (result === "accepted" && !accepted));
    setMutationState(null);
    const focused = document.activeElement;
    if (!mutation.focusAllowed || (focused !== mutation.origin && focused !== document.body)) return;
    if (accepted) {
      const row = mutation.targetId === undefined ? undefined : rows.current.get(mutation.targetId);
      const firstControl = row && Array.from(row.querySelectorAll<HTMLElement>("input:not([type='hidden']):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled), [tabindex='0']")).find(node => node.getClientRects().length);
      (firstControl ?? row ?? (add.current?.matches(":disabled") ? null : add.current) ?? group.current)?.focus();
    } else {
      const origin = mutation.origin.isConnected && !mutation.origin.matches(":disabled") ? mutation.origin : null;
      (origin ?? (add.current?.matches(":disabled") ? null : add.current) ?? group.current)?.focus();
    }
  }, [mutationState, signature]);

  function settle(mutation: Mutation, accepted: boolean) {
    if (active.current !== mutation || mutation.controller.signal.aborted) return;
    if (group.current?.matches(":disabled")) { abandon(); return; }
    setMutationState({ mutation, result: accepted ? "accepted" : "failed" });
  }

  function change(next: readonly T[], type: RepeatableFieldChange["type"], changedId: string, targetId: string | undefined, rowNotice: RowNotice, origin: HTMLButtonElement) {
    if (active.current || disabled || readOnly || origin.matches(":disabled")) return;
    const nextIds = rowIds(next, getItemId);
    const mutation: Mutation = {
      controller: new AbortController(), origin, cancelTarget: null, baselineIds: signature, expectedIds: JSON.stringify(nextIds), targetId,
      notice: rowNotice, focusAllowed: true, release: () => undefined,
    };
    const onFocus = (event: FocusEvent) => { mutation.focusAllowed = event.target === origin || event.target === mutation.cancelTarget; };
    document.addEventListener("focusin", onFocus);
    const form = group.current?.form;
    let resetTask: ReturnType<typeof setTimeout> | undefined;
    const onReset = (event: Event) => {
      clearTimeout(resetTask);
      resetTask = setTimeout(() => { if (!event.defaultPrevented && active.current === mutation) abandon(); }, 0);
    };
    form?.addEventListener("reset", onReset);
    const observer = new MutationObserver(() => { if (group.current?.matches(":disabled")) abandon(); });
    let ancestor: HTMLElement | null = group.current;
    while (ancestor) {
      if (ancestor instanceof HTMLFieldSetElement) observer.observe(ancestor, { attributes: true, attributeFilter: ["disabled"] });
      ancestor = ancestor.parentElement;
    }
    mutation.release = () => { clearTimeout(resetTask); document.removeEventListener("focusin", onFocus); form?.removeEventListener("reset", onReset); observer.disconnect(); };
    active.current = mutation;
    setFailed(false); setNotice(null); setMutationState({ mutation, result: "pending" });
    try {
      const result = onItemsChange(next, { type, id: changedId, signal: mutation.controller.signal });
      if (result && typeof result.then === "function") void result.then(value => settle(mutation, value !== false), () => settle(mutation, false));
      else settle(mutation, result !== false);
    } catch { settle(mutation, false); }
  }

  function cancel() {
    const mutation = active.current;
    if (!mutation) return;
    mutation.controller.abort(); mutation.release(); active.current = null;
    setMutationState({ mutation, result: "cancelled" });
    // The cancel action will disappear; the settled render restores its origin.
    mutation.focusAllowed = true;
  }

  const groupError = error || (failed ? labels.failed : undefined);
  const descriptionIds = [describedBy, description ? `${groupId}-description` : undefined, groupError ? `${groupId}-error` : undefined].filter(Boolean).join(" ") || undefined;
  const announcement = notice?.kind === "cancelled" ? labels.cancelled : notice ? labels[notice.kind](notice.label ?? labels.row(notice.index)) : "";
  return <LocaleDirectionProvider dir={dir ?? scopeDirection}><fieldset {...props} ref={group} id={groupId} dir={dir ?? scopeDirection} className={classes("pk-repeatable", className)} disabled={disabled} aria-describedby={descriptionIds} tabIndex={-1} data-readonly={readOnly || undefined}>
    <legend className="pk-repeatable-legend">{legend}</legend>
    {description ? <p id={`${groupId}-description`} className="pk-repeatable-description">{description}</p> : null}
    <div className="pk-repeatable-rows" aria-busy={busy || undefined}>
      {items.map((item, index) => {
        const rowId = ids[index]!;
        const idPrefix = `${groupId}-${encodeURIComponent(rowId)}`;
        const rowLabel = labelFor(item, index);
        const rowError = getRowError?.(item, index);
        return <fieldset key={rowId} ref={node => { if (node) rows.current.set(rowId, node); else rows.current.delete(rowId); }} className="pk-repeatable-row" disabled={busy} tabIndex={-1} aria-describedby={rowError ? `${idPrefix}-error` : undefined} data-row-id={rowId}>
          <legend className="pk-repeatable-row-label">{rowLabel}</legend>
          <div className="pk-repeatable-row-body">
            <div className="pk-repeatable-fields">{renderRow({ item, index, id: rowId, idPrefix, errorId: rowError ? `${idPrefix}-error` : undefined, disabled: disabled || busy, readOnly })}</div>
            {!readOnly ? <Button type="button" variant="ghost" size="sm" className="pk-repeatable-remove" disabled={disabled || busy || items.length <= minItems} aria-label={labels.remove(rowLabel)} startIcon={<TrashIcon size="sm" />} onClick={event => {
              const next = items.filter((_, rowIndex) => rowIndex !== index);
              change(next, "remove", rowId, ids[index + 1] ?? ids[index - 1], { kind: "removed", index, label: getRowLabel?.(item, index) }, event.currentTarget);
            }}>{labels.remove(rowLabel)}</Button> : null}
          </div>
          {rowError ? <div id={`${idPrefix}-error`} className="pk-field-error" role="alert"><CircleAlertIcon size="sm" /><div>{rowError}</div></div> : null}
        </fieldset>;
      })}
      {!items.length ? <p className="pk-repeatable-empty">{labels.empty}</p> : null}
    </div>
    {!readOnly ? <div className="pk-repeatable-actions">
      <Button ref={add} type="button" variant="outline" size="sm" disabled={disabled || busy || limitReached} aria-describedby={limitReached ? `${groupId}-limit` : undefined} startIcon={<PlusIcon size="sm" />} onClick={event => {
        if (active.current || limitReached || event.currentTarget.matches(":disabled")) return;
        const item = createItem();
        const itemId = getItemId(item);
        change([...items, item], "add", itemId, itemId, { kind: "added", index: items.length, label: getRowLabel?.(item, items.length) }, event.currentTarget);
      }}>{labels.add}</Button>
      {busy ? <Button ref={cancelButton} type="button" variant="ghost" size="sm" onClick={cancel}>{labels.cancel}</Button> : null}
      {limitReached ? <span id={`${groupId}-limit`} className="pk-repeatable-limit">{labels.limit(maxItems)}</span> : null}
    </div> : null}
    {groupError ? <div id={`${groupId}-error`} className="pk-field-error" role="alert"><CircleAlertIcon size="sm" /><div>{groupError}</div></div> : null}
    <p className="pk-repeatable-status" role="status" aria-atomic="true">{busy ? labels.pending : announcement}</p>
  </fieldset></LocaleDirectionProvider>;
}
