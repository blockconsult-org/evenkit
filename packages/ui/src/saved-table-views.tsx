"use client";

import { useId, useRef, useState } from "react";
import { Button } from "./button.js";
import { TextField } from "./field.js";
import { LocaleDirectionProvider, useComponentLabels, useLocaleDirection } from "./localization.js";
import { SelectField } from "./select.js";
import { validateTableViewState, type SavedTableView, type SavedTableViewState, type TableViewError, type TableViewResult } from "./saved-table-views-model.js";
import type { SavedTableViewsController } from "./use-saved-table-views.js";

export interface SavedTableViewsLabels {
  label: string; placeholder: string; apply: string; manage: string; close: string; name: string; create: string; update: string; rename: string; remove: string;
  loading: string; retry: string; discard: string; invalidStorage: string; storageUnavailable: string; invalidState: string; invalidName: string; duplicateName: string; missingView: string; viewLimit: string;
  saved: string; updated: string; renamed: string; removed: string; discarded: string; applied: (name: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { savedTableViews: SavedTableViewsLabels } }
const defaultLabels: SavedTableViewsLabels = {
  label: "Saved view", placeholder: "Choose a saved view", apply: "Apply selected view", manage: "Manage saved views", close: "Close view settings", name: "View name",
  create: "Save as new view", update: "Update selected view", rename: "Rename selected view", remove: "Delete selected view", loading: "Loading saved views…", retry: "Retry saved views", discard: "Discard unavailable saved views",
  invalidStorage: "Saved views do not match this table's schema or scope. Discard them to start again.", storageUnavailable: "Saved views could not be read or written. Check browser storage and retry.",
  invalidState: "This view contains settings that are no longer available.", invalidName: "Enter a view name of 1 to 80 characters.", duplicateName: "A view with this name already exists.", missingView: "This saved view is no longer available.", viewLimit: "Keep up to 50 saved views. Delete one before adding another.",
  saved: "View saved.", updated: "View updated.", renamed: "View renamed.", removed: "View deleted.", discarded: "Unavailable views discarded.", applied: name => `Applied ${name}.`,
};
export interface SavedTableViewsProps {
  controller: SavedTableViewsController;
  value: SavedTableViewState;
  /** Apply all settings in one host state transaction. Pagination always restarts at zero. */
  onApply: (state: SavedTableViewState & { pageIndex: 0 }, view: Pick<SavedTableView, "id" | "name">) => void;
  disabled?: boolean;
  labels?: Partial<SavedTableViewsLabels>;
  dir?: "ltr" | "rtl" | "auto";
}
type ViewNotice = { key: "saved" | "updated" | "renamed" | "removed" | "discarded" } | { key: "applied"; name: string };
export function SavedTableViews(props: SavedTableViewsProps) {
  return <SavedTableViewsSession key={props.controller.scopeKey} {...props} />;
}
function SavedTableViewsSession({ controller, value, onApply, disabled = false, labels: overrides, dir: suppliedDir }: SavedTableViewsProps) {
  const labels = useComponentLabels("savedTableViews", defaultLabels, overrides);
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const [managed, setManaged] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<TableViewError | null>(null);
  const [notice, setNotice] = useState<ViewNotice | null>(null);
  const selected = controller.views.find(view => view.id === selectedId);
  const unavailable = disabled || controller.loading || controller.error !== null;
  const errorLabels: Record<TableViewError, string> = {
    "invalid-storage": labels.invalidStorage, "storage-unavailable": labels.storageUnavailable, "invalid-state": labels.invalidState,
    "invalid-name": labels.invalidName, "duplicate-name": labels.duplicateName, "missing-view": labels.missingView, "view-limit": labels.viewLimit,
  };
  function report<T,>(result: TableViewResult<T>, success: ViewNotice): result is { ok: true; value: T } {
    setError(result.ok ? null : result.error); setNotice(result.ok ? success : null);
    return result.ok;
  }
  function apply(viewId: string) {
    const view = controller.views.find(item => item.id === viewId);
    if (!view) { setError("missing-view"); return; }
    const validated = validateTableViewState(view.state, controller.policy);
    if (!report(validated, { key: "applied", name: view.name })) return;
    setSelectedId(view.id); setName(view.name);
    onApply({ ...validated.value, pageIndex: 0 }, { id: view.id, name: view.name });
  }
  function create() {
    const result = controller.create(name, value);
    if (report(result, { key: "saved" })) { setSelectedId(result.value.id); setName(result.value.name); }
    else nameField.current?.focus();
  }
  const activeError = controller.error ?? error;
  return <LocaleDirectionProvider dir={dir}><div className="pk-saved-table-views" dir={dir}>
    <div className="pk-saved-table-views-toolbar">
      <SelectField label={labels.label} value={selected?.id ?? ""} placeholder={labels.placeholder} disabled={unavailable || controller.views.length === 0}
        options={controller.views.map(view => ({ value: view.id, label: view.name }))} onValueChange={apply} />
      <Button variant="ghost" disabled={unavailable || !selected} onClick={() => { if (selected) apply(selected.id); }}>{labels.apply}</Button>
      <Button ref={trigger} variant="outline" aria-expanded={managed} aria-controls={id} disabled={disabled} onClick={() => setManaged(open => !open)}>{labels.manage}</Button>
    </div>
    {controller.loading ? <p role="status">{labels.loading}</p> : null}
    {activeError ? <div className="pk-saved-table-views-error"><p role="alert">{errorLabels[activeError]}</p>
      {controller.error ? <div className="pk-saved-table-views-actions"><Button variant="outline" size="sm" disabled={disabled} onClick={() => { setError(null); controller.retry(); }}>{labels.retry}</Button>
        {controller.error === "invalid-storage" ? <Button variant="ghost" size="sm" disabled={disabled} onClick={() => { if (report(controller.discard(), { key: "discarded" })) { setSelectedId(""); setName(""); } }}>{labels.discard}</Button> : null}</div> : null}
    </div> : null}
    {managed ? <div id={id} className="pk-saved-table-views-panel">
      <TextField ref={nameField} label={labels.name} value={name} maxLength={80} disabled={unavailable} onChange={event => setName(event.target.value)}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.key === "Enter") { event.preventDefault(); if (!unavailable) create(); }
        }} />
      <div className="pk-saved-table-views-actions">
        <Button disabled={unavailable} onClick={create}>{labels.create}</Button>
        <Button variant="outline" disabled={unavailable || !selected} onClick={() => { if (selected) report(controller.update(selected.id, value), { key: "updated" }); }}>{labels.update}</Button>
        <Button variant="outline" disabled={unavailable || !selected} onClick={() => { if (selected) report(controller.rename(selected.id, name), { key: "renamed" }); }}>{labels.rename}</Button>
        <Button variant="ghost" disabled={unavailable || !selected} onClick={() => {
          if (selected && report(controller.remove(selected.id), { key: "removed" })) { setSelectedId(""); setName(""); nameField.current?.focus(); }
        }}>{labels.remove}</Button>
        <Button variant="ghost" onClick={() => { trigger.current?.focus(); setManaged(false); }}>{labels.close}</Button>
      </div>
    </div> : null}
    <p className="pk-saved-table-views-status" role="status">{notice ? notice.key === "applied" ? labels.applied(notice.name) : labels[notice.key] : ""}</p>
  </div></LocaleDirectionProvider>;
}
