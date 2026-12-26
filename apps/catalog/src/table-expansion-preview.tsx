import { useCallback, useRef, useState, type RefObject } from "react";
import {
  Badge, Button, ColumnSettings, DataTable, EditableTableCell, LocaleProvider, SavedTableViews, SelectField, TableRowDetails,
  useRemoteTable, useSavedTableViews, useTableExpansion, useTableSelection,
  type DataTableQuery, type InlineEditSaveContext, type InlineEditSaveResult, type InlineEditSnapshot, type SavedTableViewState,
} from "@evenkit/ui";
import "./table-expansion-preview.css";
import { tableLocalizationMessages } from "./table-localization-messages.js";

interface Project { id: string; name: string; owner: string; phase: string; revision: number }
type ViewState = SavedTableViewState & { pageIndex: number };
const initialView: ViewState = { pageIndex: 0, pageSize: 200, search: "", sort: null, filters: {}, hiddenColumnIds: [], density: "default" };
const policy = { columnIds: ["name", "owner", "phase"], requiredColumnIds: ["name"], sortIds: ["name", "owner", "phase"], filters: [{ id: "phase", values: ["Active", "Paused"] }], pageSizes: [25, 200, 1000] };
function projects(workspace: string): Project[] {
  return Array.from({ length: 1200 }, (_, index) => ({ id: `project-${index + 1}`, name: `Project ${String(index + 1).padStart(4, "0")}`,
    owner: workspace === "studio" ? ["Avery Chen", "Sam Rivera", "Jordan Lee"][index % 3]! : "Research team", phase: index % 3 === 0 ? "Paused" : "Active", revision: 1 }));
}
function pause(milliseconds: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException("Cancelled", "AbortError")); return; }
    const timer = window.setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, milliseconds);
    const abort = () => { window.clearTimeout(timer); reject(new DOMException("Cancelled", "AbortError")); };
    signal.addEventListener("abort", abort, { once: true });
  });
}

function ProjectDetails({ row, scope, fail, collapse }: { row: Project; scope: string; fail: RefObject<boolean>; collapse: () => void }) {
  const load = useCallback(async ({ signal }: { signal: AbortSignal }) => {
    await pause(200, signal);
    if (fail.current) { fail.current = false; throw new Error("Sample detail request failed."); }
    return { description: `${row.name} belongs to ${scope.includes("studio") ? "Studio" : "Research"}.`, tasks: Number(row.id.slice(8)) % 4 + 1 };
  }, [scope, row.id, row.name, row.revision, fail]);
  return <TableRowDetails contextKey={JSON.stringify([scope, row.id, row.revision])} load={load}>{details => <>
    <p><strong>{details.description}</strong></p>
    <ul>{Array.from({ length: details.tasks }, (_, index) => <li key={index}>Review milestone {index + 1} with {row.owner}.</li>)}</ul>
    <Button variant="outline" size="sm" onClick={collapse}>Collapse details</Button>
  </>}</TableRowDetails>;
}

const tableTasks = {
  "expanded-table-rows": "Expand a project to see its milestones and who will review them.",
  "saved-table-views": "Filter by project phase, then open Manage saved views to save the current layout.",
  "virtualized-table": "Go to row 180 to jump to a project outside the visible rows.",
  "editable-table": "Edit a project owner. Press Enter to save or Escape to cancel.",
};
type TablePreviewProps = { id: keyof typeof tableTasks };

export function TableExpansionPreview({ id }: TablePreviewProps) {
  const [language, setLanguage] = useState<"en" | "de" | "ar">("en");
  return <div className="table-expansion-preview">
    <LocaleProvider locale={language === "de" ? "de-DE" : language === "ar" ? "ar" : "en-US"} dir={language === "ar" ? "rtl" : "ltr"} messages={tableLocalizationMessages[language]}>
      <TableDirectoryPreview id={id} />
    </LocaleProvider>
    <div className="table-expansion-actions" role="group" aria-label="Table language">
      <span>Table language</span>
      {(["en", "de", "ar"] as const).map(value => <Button key={value} lang={value} variant="outline" size="sm" aria-pressed={language === value} onClick={() => setLanguage(value)}>{value === "en" ? "English" : value === "de" ? "Deutsch" : "العربية"}</Button>)}
    </div>
  </div>;
}
function TableDirectoryPreview({ id }: TablePreviewProps) {
  const [workspace, setWorkspace] = useState("studio");
  const [permission, setPermission] = useState("editor");
  const [view, setView] = useState<ViewState>(initialView);
  const [behavior, setBehavior] = useState("normal");
  const [viewsDisabled, setViewsDisabled] = useState(false);
  const [forceLtr, setForceLtr] = useState(false);
  const [held, setHeld] = useState<(() => void)[]>([]);
  const [, render] = useState(0);
  const [database] = useState<{ current: Record<string, Project[]> }>(() => ({ current: { studio: projects("studio"), research: projects("research") } }));
  const activeWorkspace = useRef(workspace); activeWorkspace.current = workspace;
  const failDetails = useRef(false);
  const failPage = useRef(false);
  const invalidPage = useRef(false);
  const requestCount = useRef(0);
  const phase = view.filters.phase?.[0] ?? "all";
  const scope = JSON.stringify([workspace, permission, view.search, phase]);
  const selection = useTableSelection(scope);
  const expansion = useTableExpansion(scope);
  const savedViews = useSavedTableViews({ scope: { workspaceId: workspace, userId: "catalog-user", permissionKey: permission, tableId: "project-directory", schemaKey: "1" }, policy });
  const query: DataTableQuery = { pageIndex: view.pageIndex, pageSize: view.pageSize, search: view.search, sort: view.sort };
  const load = useCallback(async (request: DataTableQuery, { signal }: { signal: AbortSignal }) => {
    requestCount.current += 1;
    await pause(120, signal);
    if (invalidPage.current) { invalidPage.current = false; return { data: [], total: -1 }; }
    if (failPage.current) { failPage.current = false; throw new Error("The sample page could not be loaded."); }
    const data = database.current[workspace]!.filter(row => (phase === "all" || row.phase === phase) && `${row.name} ${row.owner}`.toLowerCase().includes(request.search.toLowerCase()));
    const sort = request.sort;
    if (sort) data.sort((a, b) => {
      const key = sort.id === "owner" ? "owner" : sort.id === "phase" ? "phase" : "name";
      return a[key].localeCompare(b[key]) * (sort.direction === "desc" ? -1 : 1);
    });
    return { data: data.slice(request.pageIndex * request.pageSize, (request.pageIndex + 1) * request.pageSize), total: data.length };
  }, [workspace, phase]);
  const result = useRemoteTable({ query, contextKey: scope, load });
  const data = result.data.map(row => database.current[workspace]!.find(item => item.id === row.id) ?? row);
  function commit(rowId: string, snapshot: InlineEditSnapshot) {
    if (activeWorkspace.current !== workspace) return;
    database.current[workspace] = database.current[workspace]!.map(row => row.id === rowId ? { ...row, owner: snapshot.value, revision: Number(snapshot.revision) } : row);
    render(value => value + 1);
  }
  async function save(row: Project, value: string, context: InlineEditSaveContext): Promise<InlineEditSaveResult> {
    if (behavior === "held") return new Promise(resolve => {
      const finish = () => { resolve({ status: "saved", value: value.trim(), revision: Number(context.revision) + 1 }); setHeld(current => current.filter(item => item !== finish)); };
      setHeld(current => [...current, finish]);
    });
    await pause(200, context.signal);
    if (behavior === "failure") return { status: "error", message: "The owner could not be saved. Try again when the connection returns." };
    const current = database.current[workspace]!.find(item => item.id === row.id)!;
    if (current.revision !== context.revision) return { status: "conflict", value: current.owner, revision: current.revision };
    return { status: "saved", value: value.trim(), revision: Number(context.revision) + 1 };
  }
  const savedState: SavedTableViewState = { search: view.search, sort: view.sort, pageSize: view.pageSize, filters: view.filters, hiddenColumnIds: view.hiddenColumnIds, density: view.density };
  const views = <SavedTableViews controller={savedViews} value={savedState} onApply={setView} disabled={viewsDisabled} />;
  return <div className="table-expansion-preview">
    <header className="table-expansion-header">
      <h3>Project directory</h3>
      <p>{tableTasks[id]}</p>
      <p role="status" aria-label="Table scope">{workspace === "studio" ? "Studio" : "Research"} · {permission === "editor" ? "Can edit" : "Can view"}</p>
    </header>
    {id === "saved-table-views" && views}
    <DataTable data={data} getRowId={row => row.id} caption="Workspace projects" contextKey={scope} density={view.density} hiddenColumnIds={view.hiddenColumnIds} {...(forceLtr ? { dir: "ltr" as const } : {})}
      columns={[
        { id: "name", header: "Project", accessor: row => row.name, hideable: false },
        { id: "owner", header: "Owner", accessor: row => row.owner, cell: row => <EditableTableCell columnId="owner" label={`Owner of ${row.name}`} value={row.owner} revision={row.revision} readOnly={permission === "viewer"}
          required maxLength={80} validate={value => value.trim() ? undefined : "Enter an owner name."} onSave={(value, context) => save(row, value, context)} onCommit={snapshot => commit(row.id, snapshot)} /> },
        { id: "phase", header: "Phase", accessor: row => row.phase, cell: row => <Badge tone={row.phase === "Active" ? "success" : "neutral"}>{row.phase}</Badge> },
      ]} remote={{ query, total: result.total, onQueryChange: next => setView(current => ({ ...current, ...next })) }}
      searchLabel="Search workspace projects" loading={result.loading} error={result.error} onRetry={result.retry} pageSizeOptions={policy.pageSizes}
      selection={{ ...selection, getRowLabel: row => row.name, scopeLabel: "Explicit project IDs across pages of this workspace and filter" }}
      expansion={{ ...expansion, getRowLabel: row => row.name, renderDetails: (row, { collapse }) => <ProjectDetails row={row} scope={scope} fail={failDetails} collapse={collapse} /> }}
      virtualization={{ height: 440, overscan: 3 }}
      toolbar={<><SelectField label="Project phase" controlSize="sm" value={phase} options={[{ value: "all", label: "All phases" }, { value: "Active", label: "Active" }, { value: "Paused", label: "Paused" }]}
        onValueChange={value => setView(current => ({ ...current, pageIndex: 0, filters: value === "all" ? {} : { phase: [value] } }))} />
      <ColumnSettings columns={[{ id: "name", label: "Project", required: true }, { id: "owner", label: "Owner" }, { id: "phase", label: "Phase" }]}
        hiddenIds={view.hiddenColumnIds} onHiddenIdsChange={hiddenColumnIds => setView(current => ({ ...current, hiddenColumnIds: [...hiddenColumnIds] }))}
        density={view.density} onDensityChange={density => setView(current => ({ ...current, density }))} /></>} />
    {id !== "saved-table-views" && views}
    <section className="table-expansion-scenarios" aria-label="Table scenarios"><header className="table-expansion-header"><h4>Try an interruption</h4><p>Drafts survive offscreen scrolling. Changing a workspace or permission discards them.</p></header>
      <div className="table-expansion-filters">
        <SelectField label="Workspace" value={workspace} options={[{ value: "studio", label: "Studio" }, { value: "research", label: "Research" }]} onValueChange={value => { setWorkspace(value); setView(initialView); }} />
        <SelectField label="Permission" value={permission} options={[{ value: "editor", label: "Can edit" }, { value: "viewer", label: "Can view" }]} onValueChange={value => { setPermission(value); setView(initialView); }} />
        <SelectField label="Cell save behavior" value={behavior} onValueChange={setBehavior} options={[{ value: "normal", label: "Save normally" }, { value: "failure", label: "Return a save error" }, { value: "held", label: "Hold the save response" }]} />
      </div>
      <div className="table-expansion-actions">
        <Button variant="outline" onClick={() => { const row = database.current[workspace]![0]!; commit(row.id, { value: "Updated by another session", revision: row.revision + 1 }); }}>Update first owner elsewhere</Button>
        <Button variant="outline" onClick={() => { failDetails.current = true; }}>Fail next detail request</Button>
        <Button variant="outline" onClick={() => { failPage.current = true; result.retry(); }}>Fail next table request</Button>
        <Button variant="outline" onClick={() => { invalidPage.current = true; result.retry(); }}>Return an invalid table page</Button>
        <Button variant="ghost" aria-pressed={viewsDisabled} onClick={() => setViewsDisabled(value => !value)}>{viewsDisabled ? "Enable saved views" : "Disable saved views"}</Button>
        <Button variant="ghost" aria-pressed={forceLtr} onClick={() => setForceLtr(value => !value)}>{forceLtr ? "Use inherited table direction" : "Use LTR table"}</Button>
        {held.length ? <Button variant="outline" onClick={() => held[0]?.()}>Finish held cell save</Button> : null}
      </div>
      <p>Page requests <output aria-label="Table request count">{requestCount.current}</output></p>
    </section>
  </div>;
}
