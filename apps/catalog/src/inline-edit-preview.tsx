import { useRef, useState } from "react";
import {
  Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
  InlineEdit, SelectField, type InlineEditSaveContext, type InlineEditSaveResult, type InlineEditSnapshot,
} from "@evenkit/ui";
import "./forms-preview.css";

interface Project extends InlineEditSnapshot { id: string }
interface DelayedResponse { id: number; finish: () => void }

export function InlineEditPreview() {
  const [project, setProject] = useState<Project>({ id: "workshop", value: "Workshop", revision: 1 });
  const [behavior, setBehavior] = useState("normal");
  const [delayed, setDelayed] = useState<DelayedResponse[]>([]);
  const [captured, setCaptured] = useState("");
  const [disabled, setDisabled] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [preventReset, setPreventReset] = useState(false);
  const [reference, setReference] = useState<InlineEditSnapshot>({ value: "WS-01", revision: 1 });
  const sequence = useRef(0);
  const record = useRef(project);
  record.current = project;
  function commit(snapshot: InlineEditSnapshot, { contextKey }: { contextKey: string }) {
    setProject(current => current.id === contextKey ? { ...current, ...snapshot } : current);
  }
  async function save(value: string, context: InlineEditSaveContext): Promise<InlineEditSaveResult> {
    const mode = behavior;
    if (mode === "delayed") {
      // Deliberately ignore cancellation to demonstrate how obsolete responses are rejected.
      return new Promise(resolve => {
        const id = ++sequence.current;
        setDelayed(current => [...current, { id, finish: () => {
          resolve({ status: "saved", value: value.trim(), revision: Number(context.revision) + 1 });
          setDelayed(current => current.filter(response => response.id !== id));
        } }]);
      });
    }
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => { context.signal.removeEventListener("abort", abort); resolve(); }, 450);
      const abort = () => { window.clearTimeout(timer); reject(new DOMException("Cancelled", "AbortError")); };
      context.signal.addEventListener("abort", abort, { once: true });
    });
    if (mode === "failure") return { status: "error", message: "The project could not be saved. Your draft is still here." };
    if (mode === "conflict") return { status: "conflict", value: "Workshop planning", revision: Number(context.revision) + 1 };
    if (record.current.id !== context.contextKey || record.current.revision !== context.revision) {
      return { status: "conflict", value: record.current.value, revision: record.current.revision };
    }
    return { status: "saved", value: value.trim(), revision: Number(context.revision) + 1 };
  }
  const editor = {
    value: project.value, revision: project.revision, contextKey: project.id, onSave: save, onCommit: commit, required: true, maxLength: 80,
    validate: (value: string) => value.trim() ? undefined : "Enter a project name.",
  };
  return <div className="forms-preview forms-preview-stack">
    <form aria-label="Project settings" className="forms-preview-stack" onReset={event => { if (preventReset) event.preventDefault(); }} onSubmit={event => {
      event.preventDefault(); setCaptured(String(new FormData(event.currentTarget).get("projectName")));
    }}>
      <InlineEdit {...editor} label="Project name" name="projectName" disabled={disabled} readOnly={readOnly}
        hint="Shown in navigation and shared project links." />
      <div className="forms-preview-actions">
        <Button type="submit" variant="outline">Read saved name</Button>
        <Button type="reset" variant="ghost">Reset draft</Button>
      </div>
      {captured ? <p className="forms-preview-note" role="status">Saved name: {captured}</p> : null}
    </form>
    <section aria-label="Editing scenarios" className="forms-preview-stack forms-preview-secondary">
      <header className="forms-preview-header"><h3>Failed saves and conflicting edits</h3><p>Choose an outcome, then edit the project name above.</p></header>
      <SelectField label="Save behavior" value={behavior} onValueChange={setBehavior} options={[
        { value: "normal", label: "Save successfully" }, { value: "failure", label: "Return an error" },
        { value: "conflict", label: "Return a newer version" }, { value: "delayed", label: "Hold the response" },
      ]} />
      <div className="forms-preview-actions">
        <Button variant="outline" onClick={() => setProject(current => ({ ...current, value: "Workshop updated elsewhere", revision: Number(current.revision) + 1 }))}>Update from another session</Button>
        <Button variant="outline" onClick={() => setProject(current => ({ id: current.id === "workshop" ? "planning" : "workshop", value: "Workshop", revision: 1 }))}>Switch project</Button>
        <Button variant="ghost" aria-pressed={disabled} onClick={() => setDisabled(current => !current)}>{disabled ? "Enable editor" : "Disable editor"}</Button>
        <Button variant="ghost" aria-pressed={readOnly} onClick={() => setReadOnly(current => !current)}>{readOnly ? "Allow editing" : "Make read-only"}</Button>
        <Button variant="ghost" aria-pressed={preventReset} onClick={() => setPreventReset(current => !current)}>{preventReset ? "Allow draft reset" : "Prevent draft reset"}</Button>
      </div>
      {delayed.length ? <div className="forms-preview-actions"><span role="status">{delayed.length} {delayed.length === 1 ? "response" : "responses"} waiting.</span><Button variant="outline" onClick={() => delayed[0]?.finish()}>Finish delayed response</Button></div> : null}
      <p className="forms-preview-note">Current project: {project.id}. Changing projects discards the draft. A held response can finish after you cancel or switch projects.</p>
    </section>
    <section aria-label="Inline editor in a dialog" className="forms-preview-stack forms-preview-secondary">
      <header className="forms-preview-header"><h3>Edit within a dialog</h3><p>Escape cancels the edit first. Press it again to close the dialog.</p></header>
      <Dialog><DialogTrigger asChild><Button variant="outline">Open project details</Button></DialogTrigger>
        <DialogContent><DialogHeader><DialogTitle>Project details</DialogTitle><DialogDescription>Change the name without leaving this view.</DialogDescription></DialogHeader>
          <InlineEdit {...editor} label="Dialog project name" />
          <InlineEdit {...reference} contextKey="project-reference" label="Project reference" onCommit={setReference}
            onSave={(value, context) => ({ status: "saved", value, revision: Number(context.revision) + 1 })} />
          <DialogClose asChild><Button variant="outline">Close details</Button></DialogClose>
        </DialogContent>
      </Dialog>
    </section>
  </div>;
}
