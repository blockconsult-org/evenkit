"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "./button.js";
import { classes } from "./classes.js";
import { TextField } from "./field.js";
import { PencilIcon } from "./icons.js";
import { useComponentLabels, useLocaleDirection } from "./localization.js";

export interface InlineEditSnapshot { value: string; revision: string | number }
export interface InlineEditSaveContext {
  contextKey: string;
  previousValue: string;
  revision: string | number;
  signal: AbortSignal;
}
export type InlineEditSaveResult =
  | ({ status: "saved" } & InlineEditSnapshot)
  | { status: "error"; message: string }
  | ({ status: "conflict"; message?: string } & InlineEditSnapshot);
export interface InlineEditCommitContext { contextKey: string; reason: "saved" | "reload" }
export interface InlineEditLabels {
  edit: string;
  editLabel: string;
  save: string;
  cancel: string;
  reload: string;
  empty: string;
  saving: string;
  saved: string;
  cancelled: string;
  failed: string;
  conflict: string;
}
export interface InlineEditMessages extends Omit<InlineEditLabels, "editLabel"> {
  editLabel: (label: string) => string;
}
declare module "./localization.js" {
  interface KitMessageCatalog { inlineEdit: InlineEditMessages }
}
const defaultMessages: InlineEditMessages = {
  edit: "Edit", editLabel: label => `Edit ${label}`, save: "Save", cancel: "Cancel", reload: "Use latest value", empty: "Not set",
  saving: "Saving changes…", saved: "Changes saved.", cancelled: "Changes cancelled.", failed: "Could not save. Try again.",
  conflict: "This value changed while you were editing. Your draft is still here. Use the latest value before saving.",
};
export interface InlineEditProps extends InlineEditSnapshot {
  /** Identity of the record and permission scope; changing it discards this editor's draft. */
  contextKey: string;
  label: string;
  hint?: ReactNode;
  onSave: (value: string, context: InlineEditSaveContext) => InlineEditSaveResult | Promise<InlineEditSaveResult>;
  /** Publish the accepted server snapshot into controlled state synchronously. Do not send another request here. */
  onCommit: (snapshot: InlineEditSnapshot, context: InlineEditCommitContext) => void;
  /** Lets a virtualized host retain this editor while its draft is open. */
  onEditingChange?: (editing: boolean) => void;
  validate?: (value: string) => string | undefined;
  labels?: Partial<InlineEditLabels>;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  maxLength?: number;
  minLength?: number;
  placeholder?: string;
  autoComplete?: string;
  /** A containing or explicitly associated form receives the committed value, never the draft. */
  name?: string;
  form?: string;
  id?: string;
  className?: string;
  dir?: "ltr" | "rtl" | "auto";
}
interface EditSession {
  baseline: InlineEditSnapshot;
  draft: string;
  error?: string | undefined;
  saveFailed?: boolean | undefined;
  conflict?: InlineEditSnapshot | undefined;
  conflictMessage?: string | undefined;
}
interface Request { controller: AbortController; baseline: InlineEditSnapshot }
const same = (a: InlineEditSnapshot, b: InlineEditSnapshot) => a.value === b.value && a.revision === b.revision;

/** Each identity owns its draft and request lifetime, including changes between equal values. */
export function InlineEdit(props: InlineEditProps) {
  return <InlineEditSession key={props.contextKey} {...props} />;
}

function InlineEditSession(props: InlineEditProps) {
  const { value, revision, contextKey, label, hint, onSave, onCommit, validate, disabled = false, readOnly = false,
    required = false, maxLength, minLength, placeholder, autoComplete, name, form, className, dir: suppliedDirection } = props;
  const generatedId = useId();
  const id = props.id ?? `pk-inline-edit-${generatedId}`;
  const scopeDirection = useLocaleDirection();
  const dir = suppliedDirection ?? scopeDirection;
  const { editLabel, ...overrides } = props.labels ?? {};
  const messages = useComponentLabels("inlineEdit", defaultMessages, overrides);
  const labels: InlineEditLabels = { ...messages, editLabel: editLabel ?? messages.editLabel(label) };
  const [session, setSession] = useState<EditSession | null>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<"saving" | "saved" | "cancelled" | null>(null);
  const request = useRef<Request | null>(null);
  const latest = useRef(props);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const committedInput = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const focusTarget = useRef<"input" | "trigger" | null>(null);
  const editingCallback = useRef(props.onEditingChange);
  const editing = session !== null;
  const editingRef = useRef(editing);
  useLayoutEffect(() => { editingCallback.current = props.onEditingChange; editingRef.current = editing; });
  useLayoutEffect(() => { editingCallback.current?.(editing); }, [editing]);
  useLayoutEffect(() => () => { if (editingRef.current) editingCallback.current?.(false); }, []);
  const conflict = session !== null && (!same(session.baseline, props) || session.conflict !== undefined);

  function abort() {
    const active = request.current;
    request.current = null;
    active?.controller.abort();
  }
  function ownsFocus() { return root.current?.contains(root.current.ownerDocument.activeElement) ?? false; }
  function cancel(announce = true) {
    abort();
    if (ownsFocus()) focusTarget.current = "trigger";
    setSession(null); setPending(false); setNotice(announce ? "cancelled" : null);
  }
  useLayoutEffect(() => {
    latest.current = props;
    const active = request.current;
    if (active && (disabled || readOnly || !same(active.baseline, props))) {
      abort(); setPending(false); setNotice(null);
    }
  });
  useLayoutEffect(() => () => abort(), []);
  useLayoutEffect(() => {
    if (!session) return;
    const hostWindow = root.current?.ownerDocument.defaultView;
    if (!hostWindow) return;
    // Capture before a dialog's document listener without taking a global overlay layer.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !event.target
        || !("nodeType" in event.target) || !root.current?.contains(event.target as Node)) return;
      if (event.isComposing || event.keyCode === 229) { event.stopPropagation(); return; }
      event.preventDefault(); event.stopPropagation(); cancel();
    };
    hostWindow.addEventListener("keydown", escape, true);
    return () => hostWindow.removeEventListener("keydown", escape, true);
  });
  useLayoutEffect(() => {
    const destination = focusTarget.current;
    focusTarget.current = null;
    if (destination === "input") { input.current?.focus(); input.current?.select(); }
    if (destination === "trigger") (trigger.current ?? root.current)?.focus();
  });
  useLayoutEffect(() => {
    const hostForm = committedInput.current?.form;
    if (!hostForm) return;
    let active = true;
    let resetTask: ReturnType<typeof setTimeout> | undefined;
    const reset = (event: Event) => {
      clearTimeout(resetTask);
      resetTask = setTimeout(() => {
        if (active && !event.defaultPrevented) {
          if (root.current?.contains(root.current.ownerDocument.activeElement)) focusTarget.current = "trigger";
          abort(); setSession(null); setPending(false); setNotice(null);
        }
      }, 0);
    };
    hostForm.addEventListener("reset", reset);
    return () => { active = false; clearTimeout(resetTask); hostForm.removeEventListener("reset", reset); };
  }, [form]);
  useLayoutEffect(() => {
    if (!pending) return;
    const observer = new MutationObserver(() => {
      if (committedInput.current?.matches(":disabled")) { abort(); setPending(false); setNotice(null); }
    });
    let ancestor = root.current?.parentElement;
    while (ancestor) {
      if (ancestor.tagName === "FIELDSET") observer.observe(ancestor, { attributes: true, attributeFilter: ["disabled"] });
      ancestor = ancestor.parentElement;
    }
    return () => observer.disconnect();
  }, [pending]);

  async function save() {
    if (!session || request.current || disabled || readOnly || conflict || committedInput.current?.matches(":disabled")) return;
    const error = validate?.(session.draft) || (input.current && !input.current.checkValidity() ? input.current.validationMessage : undefined);
    if (error) { setSession({ ...session, error }); input.current?.focus(); return; }
    if (session.draft === session.baseline.value) { cancel(false); return; }
    const active: Request = { controller: new AbortController(), baseline: session.baseline };
    request.current = active;
    setSession({ ...session, error: undefined, saveFailed: false }); setPending(true); setNotice("saving");
    if (root.current?.ownerDocument.activeElement?.tagName === "BUTTON" && ownsFocus()) cancelButton.current?.focus();
    const current = () => request.current === active && !active.controller.signal.aborted && same(active.baseline, latest.current)
      && !latest.current.disabled && !latest.current.readOnly && !committedInput.current?.matches(":disabled");
    try {
      const result = await onSave(session.draft, { contextKey, previousValue: session.baseline.value, revision: session.baseline.revision, signal: active.controller.signal });
      if (!current()) return;
      if (result.status === "error") { setSession({ ...session, error: result.message || undefined, saveFailed: !result.message }); setNotice(null); }
      else if (result.status === "conflict") {
        setSession({ ...session, conflict: { value: result.value, revision: result.revision }, conflictMessage: result.message, error: undefined, saveFailed: false }); setNotice(null);
      } else {
        if (ownsFocus()) focusTarget.current = "trigger";
        latest.current.onCommit({ value: result.value, revision: result.revision }, { contextKey, reason: "saved" });
        setSession(null); setNotice("saved");
      }
    } catch {
      if (current()) { focusTarget.current = null; setSession({ ...session, error: undefined, saveFailed: true }); setNotice(null); }
    } finally {
      if (request.current === active) { request.current = null; setPending(false); }
    }
  }
  function reload() {
    if (!session || pending || disabled || readOnly || committedInput.current?.matches(":disabled")) return;
    const snapshot = same(session.baseline, props) && session.conflict ? session.conflict : { value, revision };
    if (!same(snapshot, props)) onCommit(snapshot, { contextKey, reason: "reload" });
    setSession({ baseline: snapshot, draft: snapshot.value }); setNotice(null); focusTarget.current = "input";
  }
  return <div ref={root} className={classes("pk-inline-edit", className)} dir={dir} role="group" aria-label={label} tabIndex={-1}
    data-editing={session !== null || undefined} data-pending={pending || undefined} data-disabled={disabled || undefined}
    onKeyDown={event => {
      if (!session || event.nativeEvent.isComposing || event.keyCode === 229) return;
      if (event.key === "Enter" && event.target === input.current) {
        event.preventDefault(); event.stopPropagation();
        if (!event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) void save();
      }
    }}>
    <input ref={committedInput} type="hidden" name={name} value={value} form={form} disabled={disabled} />
    {session ? <div className="pk-inline-edit-body">
      <TextField ref={input} id={id} label={label} hint={hint} error={conflict ? !same(session.baseline, props) ? labels.conflict : session.conflictMessage || labels.conflict : session.error ?? (session.saveFailed ? labels.failed : undefined)}
        value={session.draft} onChange={event => setSession({ ...session, draft: event.target.value, error: undefined, saveFailed: false })}
        disabled={disabled} readOnly={readOnly || pending} required={required} maxLength={maxLength} minLength={minLength}
        placeholder={placeholder} autoComplete={autoComplete} dir={dir} form={`${id}-draft-form`} />
      <div className="pk-inline-edit-actions">
        <Button type="button" onClick={() => void save()} loading={pending} disabled={disabled || readOnly || conflict}>{labels.save}</Button>
        <Button ref={cancelButton} type="button" variant="outline" onClick={() => cancel()}>{labels.cancel}</Button>
        {conflict ? <Button type="button" variant="ghost" disabled={disabled || readOnly || pending} onClick={reload}>{labels.reload}</Button> : null}
      </div>
    </div> : <>
      <span id={`${id}-label`} className="pk-inline-edit-label">{label}</span>
      <div className="pk-inline-edit-display">
        <span className="pk-inline-edit-value" data-empty={!value || undefined}>{value || labels.empty}</span>
        {!readOnly ? <Button ref={trigger} type="button" variant="ghost" disabled={disabled} aria-label={labels.editLabel}
          startIcon={<PencilIcon size="sm" />} onClick={() => {
            setSession({ baseline: { value, revision }, draft: value }); setNotice(null); focusTarget.current = "input";
          }}>{labels.edit}</Button> : null}
      </div>
      {hint ? <div className="pk-field-hint">{hint}</div> : null}
    </>}
    <p className="pk-inline-edit-status" role="status" aria-atomic="true">{notice ? labels[notice] : ""}</p>
  </div>;
}
