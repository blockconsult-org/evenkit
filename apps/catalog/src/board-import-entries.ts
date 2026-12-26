import type { CatalogEntry } from "./catalog-types.js";

const styles = '"use client";\n\nimport "@evenkit/tokens/css";\nimport "@evenkit/ui/css";\n';

export const boardImportEntries: readonly CatalogEntry[] = [
  {
    id: "kanban-board", name: "Project board and reorderable lists", group: "Compositions",
    description: "Cards and columns with touch handles, keyboard moves, filtering, asynchronous persistence and rollback.",
    tags: ["kanban", "board", "project", "drag", "drop", "reorder", "touch", "list"],
    source: "Original kit composition · pointer events and native controls", sourceUrl: "https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events",
    usage: `${styles}
import { KanbanBoard, ReorderableList, type KanbanColumn } from "@evenkit/ui";

const columns: readonly KanbanColumn[] = [
  { id: "planned", title: "Planned", items: [
    { id: "research", title: "Interview workspace owners", tags: ["Research"] },
    { id: "copy", title: "Review empty states", tags: ["Content"] },
  ] },
  { id: "active", title: "In progress", items: [
    { id: "import", title: "Build contact import", tags: ["Engineering"] },
  ] },
  { id: "done", title: "Done", items: [] },
];

export function ProjectBoard() {
  return <div>
    <KanbanBoard title="Workspace release" defaultColumns={columns}
      onSave={async (next, { signal }) => {
        signal.throwIfAborted();
        // Replace browser storage with your authenticated persistence adapter.
        // Reject on failure; the board restores its previous order.
        localStorage.setItem("project-board", JSON.stringify(next));
      }} />
    <ReorderableList title="Release checklist" defaultItems={[
      { id: "keyboard", title: "Check keyboard navigation" },
      { id: "mobile", title: "Review the mobile layout" },
    ]} onSave={async (items, { signal }) => {
      signal.throwIfAborted();
      localStorage.setItem("release-checklist", JSON.stringify(items));
    }} />
  </div>;
}
// Load and validate saved data before mounting. Change the React key to replace
// a board snapshot. Alt + arrow keys and visible controls move cards.
`,
  },
  {
    id: "csv-import", name: "CSV import workflow", group: "Compositions",
    description: "Upload, column mapping, validation, duplicates, partial success, cancellation, retry and downloadable row errors.",
    tags: ["csv", "import", "upload", "mapping", "validation", "duplicates", "retry", "table"],
    source: "Original kit composition · bounded CSV parser and DataTable", sourceUrl: "https://www.rfc-editor.org/rfc/rfc4180",
    usage: `${styles}
import { useRef, useState } from "react";
import { CsvImport, type CsvImportField } from "@evenkit/ui";

const fields: readonly CsvImportField[] = [
  { id: "name", label: "Name", required: true },
  { id: "email", label: "Email", required: true,
    validate: value => /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value) ? undefined : "Enter an email address." },
];

export function ContactImport() {
  const [contacts, setContacts] = useState<readonly { name: string; email: string }[]>([]);
  const committed = useRef(new Set<string>());
  return <div>
    <CsvImport title="Import contacts" fields={fields}
      duplicateKey={record => (record.email ?? "").trim().toLowerCase()}
      onImportRow={async (row, { signal, idempotencyKey }) => {
        signal.throwIfAborted();
        if (!committed.current.has(idempotencyKey)) {
          committed.current.add(idempotencyKey);
          setContacts(current => [...current, {
            name: row.record.name ?? "", email: row.record.email ?? "",
          }]);
        }
        return { status: "success" };
      }} />
    <p>{contacts.length} contacts imported in this example.</p>
  </div>;
}
// In production, enforce idempotencyKey on your server and validate authorization
// and fields there. Cancellation waits for the current row to settle. Successful
// rows are retained and excluded from retry; invalid rows stay in the error report.
`,
  },
];
