"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection, AppliedFilters, Badge, Button, CircleCheckIcon, DataTable, Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, FilterBar, FormSection, IconButton, Inline, PageHeader, PencilIcon, PlusIcon, RotateCcwIcon, SaveStatus, SearchField, SelectField, Stack, TextareaField, TextField, type DataTableColumn } from "@evenkit/ui";

export interface RecordWorkflowLabels {
  title: string; description: string; active: string; draft: string; project: string; status: string; notes: string; noNotes: string; actions: string; edit: string;
  create: string; filters: string; find: string; clearSearch: string; statusFilter: string; allStatuses: string; caption: string;
  noMatches: string; empty: string; noMatchesHint: string; emptyHint: string; clearFilters: string; createFirst: string;
  discardTitle: string; discardDescription: string; discardHint: string; keepEditing: string; discard: string; editTitle: string; createDescription: string;
  details: string; name: string; requiredName: string; projectNotes: string; reset: string; notSaved: string; cancelled: string;
  saving: string; dirty: string; clean: string; cancelSave: string; cancel: string; retry: string; save: string;
  workflow: (title: string) => string; total: (count: number, locale: string) => string; matching: (count: number, locale: string) => string;
  viewRecord: (name: string) => string; editRecord: (name: string) => string; updateRecord: (name: string) => string;
  searchFilter: (query: string) => string; appliedStatus: (status: "draft" | "active") => string; saved: (name: string) => string;
  saveFailed: (hostMessage: string | null) => string;
}
declare module "@evenkit/ui" { interface KitMessageCatalog { recordWorkflow: RecordWorkflowLabels } }
const defaultLabels: RecordWorkflowLabels = {
  title: "Projects", description: "Review and update projects.", active: "Active", draft: "Draft", project: "Project", status: "Status", notes: "Notes", noNotes: "No notes", actions: "Actions", edit: "Edit",
  create: "Create project", filters: "Project filters", find: "Find projects", clearSearch: "Clear project search", statusFilter: "Project status", allStatuses: "All statuses", caption: "Project records",
  noMatches: "No projects match these filters", empty: "No projects yet", noMatchesHint: "Clear the applied filters to see your projects.", emptyHint: "Create a project to start this list.", clearFilters: "Clear filters", createFirst: "Create your first project",
  discardTitle: "Discard changes?", discardDescription: "Your unsaved changes will be removed.", discardHint: "Keep editing to return to this draft, or discard it and return to the list.", keepEditing: "Keep editing", discard: "Discard changes", editTitle: "Edit project", createDescription: "Set the name, status and notes for a new project.",
  details: "Project details", name: "Project name", requiredName: "Enter a project name.", projectNotes: "Project notes", reset: "Reset changes", notSaved: "Project was not saved", cancelled: "Save cancelled. Your draft is still available.",
  saving: "Saving project…", dirty: "Unsaved changes", clean: "No unsaved changes", cancelSave: "Cancel save", cancel: "Cancel", retry: "Retry save", save: "Save project",
  workflow: title => `${title} workflow`, total: (count, locale) => `${new Intl.NumberFormat(locale).format(count)} ${count === 1 ? "project" : "projects"} in total`,
  matching: (count, locale) => `${new Intl.NumberFormat(locale).format(count)} matching ${count === 1 ? "project" : "projects"}.`,
  viewRecord: name => `View ${name}`, editRecord: name => `Edit ${name}`, updateRecord: name => `Update ${name}.`, searchFilter: query => `Search: ${query}`, appliedStatus: status => `Status: ${status}`,
  saved: name => `${name} saved.`, saveFailed: message => `${message ?? "The project could not be saved. Try again."} Your draft is available for retry.`,
};
type SaveError = { kind: "host"; message: string } | { kind: "fallback" };

export interface WorkflowRecord { id: string; name: string; notes: string; status: "draft" | "active" }
export interface WorkflowDraft { id?: string; name: string; notes: string; status: "draft" | "active" }
export interface RecordWorkflowProps {
  records: readonly WorkflowRecord[];
  onSave: (draft: WorkflowDraft, context: { signal: AbortSignal }) => Promise<WorkflowRecord>;
  title?: string;
  description?: string;
  loading?: boolean;
  error?: ReactNode;
  onRetry?: () => void;
  initialEditId?: string;
  /** Show record details when its name is activated; routing stays with the host. */
  onOpenRecord?: (record: WorkflowRecord) => void;
  /** Mount the existing editor without its list, using initialEditId. */
  editorOnly?: boolean;
  onEditorClose?: () => void;
  dir?: "ltr" | "rtl";
  labels?: Partial<RecordWorkflowLabels>;
}
interface Editor { original: WorkflowDraft; draft: WorkflowDraft }
const blank: WorkflowDraft = { name: "", notes: "", status: "draft" };
function sameDraft(left: WorkflowDraft, right: WorkflowDraft) { return left.name === right.name && left.notes === right.notes && left.status === right.status; }

/** Editable application block. The host owns records, persistence, IDs and authorization. */
export function RecordWorkflow({ records, onSave, title: suppliedTitle, description: suppliedDescription, loading = false, error, onRetry, initialEditId, onOpenRecord, editorOnly = false, onEditorClose, dir: suppliedDirection, labels: overrides }: RecordWorkflowProps) {
  const { locale } = useLocale();
  const inheritedDirection = useLocaleDirection();
  const dir = suppliedDirection ?? inheritedDirection;
  const labels = useComponentLabels("recordWorkflow", defaultLabels, overrides);
  const title = suppliedTitle ?? labels.title;
  const description = suppliedDescription ?? labels.description;
  const statusOptions = [{ value: "draft", label: labels.draft }, { value: "active", label: labels.active }];
  const initial = records.find(record => record.id === initialEditId);
  const [editor, setEditor] = useState<Editor | null>(() => initial ? { original: { ...initial }, draft: { ...initial } } : null);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [appliedStatus, setAppliedStatus] = useState("all");
  const [attempted, setAttempted] = useState(false);
  const [pending, setPending] = useState(false);
  const [saveError, setSaveError] = useState<SaveError | null>(null);
  const [saveNote, setSaveNote] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const request = useRef<AbortController | null>(null);
  const createButton = useRef<HTMLButtonElement>(null);
  const returnTarget = useRef<HTMLButtonElement | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const keepEditing = useRef<HTMLButtonElement>(null);
  const formId = useId();
  const dirty = editor !== null && !sameDraft(editor.original, editor.draft);
  const dirtyFilters = query !== appliedQuery || status !== appliedStatus;
  const filtered = records.filter(record => record.name.toLocaleLowerCase(locale).includes(appliedQuery.toLocaleLowerCase(locale)) && (appliedStatus === "all" || record.status === appliedStatus));

  useEffect(() => () => request.current?.abort(), []);
  useLayoutEffect(() => { if (confirmDiscard) keepEditing.current?.focus(); }, [confirmDiscard]);

  function cancelSave(note = true) {
    request.current?.abort(); request.current = null; setPending(false); setSaveNote(note);
  }
  function closeEditor() {
    request.current?.abort(); request.current = null; setPending(false); setConfirmDiscard(false); setEditor(null); setSaveError(null); setSaveNote(false);
    onEditorClose?.();
  }
  function requestClose() {
    request.current?.abort(); request.current = null; setPending(false);
    if (dirty) setConfirmDiscard(true); else closeEditor();
  }
  function openEditor(record: WorkflowRecord | null, target: HTMLButtonElement) {
    request.current?.abort(); request.current = null;
    const draft = record ? { ...record } : { ...blank };
    returnTarget.current = target;
    setEditor({ original: { ...draft }, draft }); setAttempted(false); setPending(false); setSaveError(null); setSaveNote(false); setConfirmDiscard(false); setResult(null);
  }
  function patchDraft(update: Partial<WorkflowDraft>) { setEditor(current => current ? { ...current, draft: { ...current.draft, ...update } } : current); setSaveError(null); setSaveNote(false); }
  function resetDraft() {
    cancelSave(false);
    setEditor(current => current ? { ...current, draft: { ...current.original } } : current);
    setAttempted(false); setSaveError(null); nameInput.current?.focus();
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || request.current) return;
    setAttempted(true);
    if (!editor.draft.name.trim()) { nameInput.current?.focus(); return; }
    const controller = new AbortController();
    request.current = controller;
    cancelButton.current?.focus(); setPending(true); setSaveError(null); setSaveNote(false);
    try {
      const saved = await onSave({ ...editor.draft, name: editor.draft.name.trim() }, { signal: controller.signal });
      if (controller.signal.aborted || request.current !== controller) return;
      setResult(saved.name); closeEditor();
    } catch (failure: unknown) {
      if (controller.signal.aborted || request.current !== controller) return;
      setSaveError(failure instanceof Error && failure.message.trim() ? { kind: "host", message: failure.message } : { kind: "fallback" });
    } finally {
      if (request.current === controller) { request.current = null; setPending(false); }
    }
  }
  function clearFilters() { setQuery(""); setAppliedQuery(""); setStatus("all"); setAppliedStatus("all"); }
  const columns: readonly DataTableColumn<WorkflowRecord>[] = [
    { id: "name", header: labels.project, accessor: record => record.name, overflow: "wrap", ...(onOpenRecord ? { cell: (record: WorkflowRecord) => <Button variant="link" size="sm" aria-label={labels.viewRecord(record.name)} onClick={() => onOpenRecord(record)}>{record.name}</Button> } : {}) },
    { id: "status", header: labels.status, accessor: record => record.status === "active" ? labels.active : labels.draft, cell: record => <Badge size="sm" tone={record.status === "active" ? "success" : "neutral"} dot>{record.status === "active" ? labels.active : labels.draft}</Badge> },
    { id: "notes", header: labels.notes, accessor: record => record.notes || labels.noNotes, overflow: "wrap", cell: record => <span style={{ display: "block", minWidth: "var(--pk-layout-sidebar)" }}>{record.notes || labels.noNotes}</span> },
    { id: "actions", header: labels.actions, accessor: () => "", sortable: false, searchable: false, cell: record => <IconButton label={labels.edit} aria-label={labels.editRecord(record.name)} onClick={event => openEditor(record, event.currentTarget)}><PencilIcon size="sm" /></IconButton> },
  ];
  const hostError = saveError?.kind === "host" ? saveError.message : null;
  const suppliedErrorText = saveError ? labels.saveFailed(hostError) : "";
  const errorText = suppliedErrorText.trim() ? suppliedErrorText : saveError ? defaultLabels.saveFailed(hostError) : "";
  const requiredName = labels.requiredName.trim() ? labels.requiredName : defaultLabels.requiredName;
  return <LocaleDirectionProvider dir={dir}><section dir={dir} className="pk-record-workflow" aria-label={labels.workflow(title)}>
    {!editorOnly ? <>
    <header><PageHeader headingAs="h2" title={title} description={description} metadata={labels.total(records.length, locale)} actions={<Button ref={createButton} startIcon={<PlusIcon size="sm" />} onClick={event => openEditor(null, event.currentTarget)}>{labels.create}</Button>} /></header>
    <Stack gap="3">
      <FilterBar aria-label={labels.filters} dirty={dirtyFilters} busy={loading} status={labels.matching(filtered.length, locale)} onApply={() => { setAppliedQuery(query.trim()); setQuery(query.trim()); setAppliedStatus(status); }} onClear={clearFilters}>
        <SearchField ref={searchInput} label={labels.find} clearLabel={labels.clearSearch} name="query" value={query} onChange={event => setQuery(event.target.value)} />
        <SelectField label={labels.statusFilter} name="status" options={[{ value: "all", label: labels.allStatuses }, ...statusOptions]} value={status} onValueChange={setStatus} />
      </FilterBar>
      <AppliedFilters filters={[...(appliedQuery ? [{ id: "query", label: labels.searchFilter(appliedQuery) }] : []), ...(appliedStatus !== "all" ? [{ id: "status", label: labels.appliedStatus(appliedStatus === "active" ? "active" : "draft") }] : [])]} onRemove={id => { if (id === "query") { setAppliedQuery(""); setQuery(""); } else { setAppliedStatus("all"); setStatus("all"); } }} onClear={clearFilters} />
    </Stack>
    <DataTable caption={labels.caption} data={filtered} columns={columns} getRowId={record => record.id} searchable={false} initialPageSize={3} pageSizeOptions={[3, 5, 10]} loading={loading} {...(error === undefined ? {} : { error })} {...(onRetry ? { onRetry } : {})} emptyTitle={records.length ? labels.noMatches : labels.empty} emptyDescription={records.length ? labels.noMatchesHint : labels.emptyHint} emptyAction={records.length ? <Button onClick={() => { clearFilters(); searchInput.current?.focus(); }}>{labels.clearFilters}</Button> : <Button onClick={event => openEditor(null, event.currentTarget)}>{labels.createFirst}</Button>} />
    <Inline className="pk-record-result" role="status" gap="2">{result ? <CircleCheckIcon size="sm" /> : null}{result === null ? "" : labels.saved(result)}</Inline>
    </> : null}
    <Dialog open={editor !== null} onOpenChange={open => { if (!open) requestClose(); }}>
      <DialogContent showCloseButton={false} scroll="body" onCloseAutoFocus={event => { event.preventDefault(); (returnTarget.current?.isConnected ? returnTarget.current : createButton.current)?.focus(); }} onEscapeKeyDown={event => { event.preventDefault(); if (confirmDiscard) { setConfirmDiscard(false); queueMicrotask(() => nameInput.current?.focus()); } else requestClose(); }} onPointerDownOutside={event => { event.preventDefault(); if (!confirmDiscard) requestClose(); }}>
        {confirmDiscard ? <><DialogHeader><DialogTitle>{labels.discardTitle}</DialogTitle><DialogDescription>{labels.discardDescription}</DialogDescription></DialogHeader><DialogBody><p>{labels.discardHint}</p></DialogBody><DialogFooter><Button ref={keepEditing} variant="outline" onClick={() => { setConfirmDiscard(false); queueMicrotask(() => nameInput.current?.focus()); }}>{labels.keepEditing}</Button><Button variant="destructive" onClick={closeEditor}>{labels.discard}</Button></DialogFooter></> : <>
          <DialogHeader><DialogTitle>{editor?.draft.id ? labels.editTitle : labels.create}</DialogTitle><DialogDescription>{editor?.original.id ? labels.updateRecord(editor.original.name) : labels.createDescription}</DialogDescription></DialogHeader>
          <DialogBody><form id={formId} onSubmit={event => { void submit(event); }} className="pk-record-form">
            <FormSection heading={labels.details} headingAs="h3">
              <TextField ref={nameInput} label={labels.name} name="name" required autoComplete="off" value={editor?.draft.name ?? ""} disabled={pending} onInvalid={() => setAttempted(true)} onChange={event => patchDraft({ name: event.target.value })} error={attempted && !editor?.draft.name.trim() ? requiredName : undefined} />
              <SelectField label={labels.status} name="record-status" options={statusOptions} value={editor?.draft.status ?? "draft"} disabled={pending} onValueChange={value => { if (value === "draft" || value === "active") patchDraft({ status: value }); }} />
            </FormSection>
            <FormSection heading={labels.notes} headingAs="h3">
              <TextareaField label={labels.projectNotes} name="notes" optional value={editor?.draft.notes ?? ""} disabled={pending} onChange={event => patchDraft({ notes: event.target.value })} />
            </FormSection>
            <IconButton className="pk-record-reset" label={labels.reset} disabled={pending || !dirty} onClick={resetDraft}><RotateCcwIcon size="sm" /></IconButton>
          </form></DialogBody>
          <DialogFooter className="pk-record-footer">
            <SaveStatus state={saveError ? "error" : pending ? "saving" : dirty ? "dirty" : "idle"} role={saveError ? "alert" : "status"} heading={saveError ? labels.notSaved : undefined}>
              {saveError ? errorText : saveNote ? labels.cancelled : pending ? labels.saving : dirty ? labels.dirty : labels.clean}
            </SaveStatus>
            <div className="pk-record-footer-actions"><Button ref={cancelButton} variant="outline" onClick={() => pending ? cancelSave() : requestClose()}>{pending ? labels.cancelSave : labels.cancel}</Button><Button type="submit" form={formId} loading={pending}>{saveError ? labels.retry : labels.save}</Button></div>
          </DialogFooter>
        </>}
      </DialogContent>
    </Dialog>
  </section></LocaleDirectionProvider>;
}
