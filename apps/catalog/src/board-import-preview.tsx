import { useRef, useState } from "react";
import { Avatar, Badge, Button, ButtonLink, Card, CardBody, CsvImport, DownloadIcon, Inline, KanbanBoard, ReorderableList, Stack, validateKanbanColumns, type CsvImportField, type KanbanColumn } from "@evenkit/ui";

const initialColumns: readonly KanbanColumn[] = [
  { id: "planned", title: "Planned", items: [
    { id: "research", title: "Interview workspace owners", description: "Collect feedback on the project overview.", tags: ["Research", "Mira"] },
    { id: "copy", title: "Review empty states", description: "Explain how to add the first record.", tags: ["Content", "Jon"] },
  ] },
  { id: "active", title: "In progress", items: [
    { id: "import", title: "Build contact import", description: "Map columns and report invalid email addresses.", tags: ["Engineering", "Sam"] },
    { id: "design", title: "Design the workspace tree", description: "Check keyboard and narrow-screen navigation.", tags: ["Design", "Mira"] },
  ] },
  { id: "done", title: "Done", items: [{ id: "tokens", title: "Document theme tokens", description: "Examples for light and dark appearances.", tags: ["Documentation", "Jon"] }] },
];
const boardStorageKey = "evenkit.example.project-board.v1";

function readBoard(): readonly KanbanColumn[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(boardStorageKey) ?? "null");
    if (!Array.isArray(value) || !value.every((column: unknown) => {
      if (!column || typeof column !== "object" || !("id" in column) || typeof column.id !== "string" || !("title" in column) || typeof column.title !== "string" || !("items" in column) || !Array.isArray(column.items)) return false;
      return column.items.every((item: unknown) => item && typeof item === "object" && "id" in item && typeof item.id === "string" && "title" in item && typeof item.title === "string" && (!("description" in item) || typeof item.description === "string") && (!("tags" in item) || Array.isArray(item.tags) && item.tags.every((tag: unknown) => typeof tag === "string")) && !("content" in item));
    })) return initialColumns;
    const columns = value as readonly KanbanColumn[];
    validateKanbanColumns(columns);
    return columns;
  } catch { return initialColumns; }
}

function delay(signal: AbortSignal, milliseconds = 350): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException("Cancelled", "AbortError")); return; }
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, milliseconds);
    function abort() { clearTimeout(timer); signal.removeEventListener("abort", abort); reject(new DOMException("Cancelled", "AbortError")); }
    signal.addEventListener("abort", abort, { once: true });
  });
}

function ProjectBoardExample() {
  const [saved, setSaved] = useState(readBoard);
  const [version, setVersion] = useState(0);
  const [failNext, setFailNext] = useState(false);
  const fail = useRef(false);
  return <Stack gap="6">
    <Inline justify="between"><p>Plan the release. Changes are saved in this browser.</p><Badge size="sm" variant="outline">Project board example</Badge></Inline>
    <KanbanBoard key={version} title="Workspace release" defaultColumns={saved} renderItem={item => <><p>{item.description}</p><Inline justify="between" gap="2"><Badge size="sm">{item.tags?.[0]}</Badge>{item.tags?.[1] && <Inline gap="2"><Avatar name={item.tags[1]} size="sm" decorative /><span style={{ fontSize: "var(--pk-font-size-xs)", color: "var(--pk-color-fg-muted)" }}>{item.tags[1]}</span></Inline>}</Inline></>} onSave={async (columns, { signal }) => {
      await delay(signal);
      if (fail.current) { fail.current = false; setFailNext(false); throw new Error("The project service is unavailable."); }
      localStorage.setItem(boardStorageKey, JSON.stringify(columns));
    }} />
    <Stack gap="2"><Inline gap="2"><Button size="sm" variant="outline" onClick={() => { fail.current = true; setFailNext(true); }}>Fail next board save</Button><Button size="sm" variant="ghost" onClick={() => { localStorage.removeItem(boardStorageKey); setSaved(initialColumns); setVersion(value => value + 1); fail.current = false; setFailNext(false); }}>Reset example board</Button></Inline>{failNext && <p role="status">The next move will fail so you can check rollback.</p>}</Stack>
    <ReorderableList title="Release checklist" defaultItems={[
      { id: "accessibility", title: "Check keyboard navigation" },
      { id: "mobile", title: "Review the mobile layout" },
      { id: "publish", title: "Publish release notes" },
    ]} onSave={async (_items, { signal }) => { await delay(signal); }} />
  </Stack>;
}

const fields: readonly CsvImportField[] = [
  { id: "name", label: "Name", required: true },
  { id: "email", label: "Email", required: true, validate: value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? undefined : "Enter an email address." },
  { id: "team", label: "Team" },
];
const sampleCsv = 'Name,Email,Team\r\nMira Chen,mira@example.com,Design\r\nJon Baker,jon@example.com,Content\r\nSam Rivera,sam@example.com,Engineering\r\nMissing email,,Research\r\nMira Chen,mira@example.com,Design\r\n"Lea, support",lea@example.com,Support\r\n';

function ContactImportExample() {
  const [imported, setImported] = useState<readonly { key: string; name: string; email: string }[]>([]);
  const completed = useRef(new Set<string>());
  const attempts = useRef(new Map<string, number>());
  return <Stack gap="6">
    <Inline justify="between" gap="3"><p style={{ flex: "1 1 calc(var(--pk-space-16) * 4)", margin: 0, fontSize: "var(--pk-font-size-sm)", color: "var(--pk-color-fg-muted)" }}>Try the sample: a missing email, a duplicate, and one failed import.</p><ButtonLink size="sm" variant="ghost" startIcon={<DownloadIcon size="sm" />} href={`data:text/csv;charset=utf-8,${encodeURIComponent(sampleCsv)}`} download="sample-contacts.csv">Download sample CSV</ButtonLink></Inline>
    <CsvImport title="Import contacts" fields={fields} duplicateKey={record => (record.email ?? "").trim().toLocaleLowerCase()} onImportRow={async (row, { signal, idempotencyKey }) => {
      if (completed.current.has(idempotencyKey)) return { status: "success" };
      await delay(signal, 550);
      const attempt = (attempts.current.get(idempotencyKey) ?? 0) + 1;
      attempts.current.set(idempotencyKey, attempt);
      if (row.record.email === "jon@example.com" && attempt === 1) return { status: "error", message: "The contact service timed out. Retry this row." };
      completed.current.add(idempotencyKey);
      setImported(current => [...current, { key: idempotencyKey, name: row.record.name ?? "", email: row.record.email ?? "" }]);
      return { status: "success" };
    }} />
    {imported.length > 0 && <section aria-label="Imported contacts"><Card variant="outline"><CardBody><Stack gap="3"><Inline justify="between"><h3 style={{ margin: 0, fontSize: "var(--pk-font-size-base)" }}>Imported contacts ({imported.length})</h3><Badge tone="success" size="sm">Saved</Badge></Inline><ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "var(--pk-space-3)" }}>{imported.map(contact => <li key={contact.key}><Inline gap="3"><Avatar name={contact.name} size="sm" decorative /><Stack gap="0"><strong style={{ fontSize: "var(--pk-font-size-sm)" }}>{contact.name}</strong><span style={{ fontSize: "var(--pk-font-size-xs)", color: "var(--pk-color-fg-muted)", overflowWrap: "anywhere" }}>{contact.email}</span></Stack></Inline></li>)}</ul></Stack></CardBody></Card></section>}
  </Stack>;
}

export function BoardImportPreview({ id }: { id: string }) {
  return id === "kanban-board" ? <ProjectBoardExample /> : <ContactImportExample />;
}
