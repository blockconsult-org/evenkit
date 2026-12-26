"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { Button, EmptyState, FormSection, Inline, PageHeader, SelectField, Spinner, UploadQueue, useUploadQueue } from "@evenkit/ui";
import { RecordWorkflow, type WorkflowDraft } from "../../blocks/record-workflow";
import { dataRequest, downloadPath, mutateData, workspaceUpload } from "../../lib/workspace-data/client";
import { WorkspaceDataError, recordSchema, snapshotSchema, uploadLimit, workspaceSchema, type Workspace, type WorkspaceSnapshot } from "../../lib/workspace-data/contracts";

function WorkspaceContents({ workspace }: { workspace: Workspace }) {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cleanup, setCleanup] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [cleaning, setCleaning] = useState(false);
  const active = useRef(true);
  const createId = useRef<string | null>(null);
  const requests = useRef(new Map<string, string>());
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const reload = useCallback(() => { if (active.current) setRefresh(current => current + 1); }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    void dataRequest(`/api/workspace-data?workspace=${encodeURIComponent(workspace.id)}`, { signal: controller.signal }).then(value => {
      if (!controller.signal.aborted) setSnapshot(snapshotSchema.parse(value));
    }).catch(failure => {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "The workspace could not be loaded.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [workspace.id, refresh]);
  const upload = useMemo(() => workspaceUpload(workspace.id, reload), [workspace.id, reload]);
  const queue = useUploadQueue({ upload, concurrency: 2, maxFiles: 8 });

  async function save(draft: WorkflowDraft, { signal }: { signal: AbortSignal }) {
    // This copied block spreads its original record into the draft. The host-owned
    // revision therefore stays tied to the editor's starting snapshot across refreshes.
    const revision = draft.id ? z.object({ revision: z.number().int().positive() }).parse(draft).revision : 0;
    if (!draft.id && !createId.current) createId.current = crypto.randomUUID();
    const recordId = draft.id ?? createId.current!;
    const payload = { operation: "save" as const, workspaceId: workspace.id, recordId, expectedRevision: revision, name: draft.name, notes: draft.notes, status: draft.status };
    const fingerprint = JSON.stringify(payload);
    let requestId = requests.current.get(fingerprint);
    if (!requestId) { requestId = crypto.randomUUID(); requests.current.set(fingerprint, requestId); }
    try {
      const saved = recordSchema.parse(await mutateData({ ...payload, requestId }, signal));
      signal.throwIfAborted();
      if (active.current) setSnapshot(current => current ? { ...current, records: [saved, ...current.records.filter(record => record.id !== saved.id)] } : current);
      requests.current.delete(fingerprint); createId.current = null;
      return saved;
    } catch (failure) {
      if (failure instanceof WorkspaceDataError && failure.status === 409) throw new Error("This project changed. Your draft is kept. Copy the changes you need, close this editor, refresh records, and reopen the latest project.", { cause: failure });
      throw failure;
    }
  }
  async function clean() {
    setCleaning(true); setCleanup("");
    try {
      const result = z.object({ checked: z.number(), removed: z.number(), pending: z.number() }).parse(await mutateData({ operation: "cleanup", workspaceId: workspace.id }));
      if (active.current) setCleanup(result.pending ? `${result.pending} cleanup requests still need a retry.` : `Cleanup checked ${result.checked} abandoned uploads.`);
    } catch (failure) { if (active.current) setCleanup(failure instanceof Error ? failure.message : "Cleanup failed. Try again."); }
    finally { if (active.current) setCleaning(false); }
  }
  return <div className="starter-stack">
    <Inline justify="between"><p className="starter-muted">Saved projects and finalized files remain after reload. Cancelling a save stops waiting; refresh to check whether it completed.</p><Button variant="outline" disabled={loading} onClick={reload}>Refresh records and files</Button></Inline>
    {loading ? <p role="status"><Spinner label="Loading workspace data" /> Loading workspace data</p> : null}
    {error ? <div role="alert"><p>{error}</p><Button variant="outline" onClick={reload}>Retry workspace</Button></div> : null}
    {snapshot ? <>
      <RecordWorkflow records={snapshot.records} onSave={save} loading={loading} title="Saved projects" description="Concurrent edits require a fresh revision. A conflicting save keeps your draft." onEditorClose={() => { createId.current = null; }} />
      <FormSection heading="Private files" description="PNG, JPEG, and PDF files up to 5 MB. Downloads require current workspace access.">
        <UploadQueue queue={queue} label="Upload private files" accept="image/png,image/jpeg,application/pdf,.png,.jpg,.jpeg,.pdf" maxBytes={uploadLimit} hint="Up to 8 files in this queue. File contents and filename extensions are checked on the server." />
        {snapshot.files.length ? <ul className="starter-stack" aria-label="Saved private files">{snapshot.files.map(file => <li key={file.id}><a href={downloadPath(workspace.id, file.id)}>{file.file_name}</a></li>)}</ul> : <p>No finalized files in this workspace.</p>}
        <Button variant="outline" disabled={cleaning} onClick={() => { void clean(); }}>{cleaning ? "Cleaning abandoned uploads…" : "Clean abandoned uploads"}</Button>
        <p role="status">{cleanup}</p>
      </FormSection>
    </> : !loading && !error ? <EmptyState title="Workspace is empty" description="Refresh to load its projects and files." /> : null}
  </div>;
}

export function DurableWorkspaceView() {
  const [workspaces, setWorkspaces] = useState<readonly Workspace[]>([]);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    void dataRequest("/api/workspace-data", { signal: controller.signal }).then(value => {
      const available = z.array(workspaceSchema).parse(value);
      if (controller.signal.aborted) return;
      setWorkspaces(available); setSelected(current => available.some(workspace => workspace.id === current) ? current : available[0]?.id ?? "");
    }).catch(failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Workspace access could not be loaded."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]);
  const workspace = workspaces.find(item => item.id === selected);
  return <div className="starter-stack">
    <PageHeader title="Durable workspace" description="An authenticated example with revisioned projects and private file storage." />
    {loading ? <p role="status">Loading your workspaces…</p> : null}
    {error ? <div role="alert"><p>{error}</p><Button onClick={() => setRetry(current => current + 1)}>Retry workspace access</Button></div> : null}
    {!loading && !error && !workspaces.length ? <EmptyState title="No workspace access" description="Ask the application owner to add your verified account to a workspace." /> : null}
    {workspace ? <><SelectField label="Stored workspace" value={selected} onValueChange={setSelected} options={workspaces.map(item => ({ value: item.id, label: item.name }))} hint="Switching workspaces closes unsaved editors and cancels active transfers." /><WorkspaceContents key={workspace.id} workspace={workspace} /></> : null}
  </div>;
}
