import type { CatalogEntry } from "./catalog-types.js";

export const inlineEditEntry: CatalogEntry = {
  id: "inline-edit", name: "Inline editing", group: "Controls", inventoryIds: ["C13"],
  description: "Edit a saved value in place, recover failed saves, and review newer versions without losing your draft.",
  tags: ["edit", "inline", "save", "cancel", "draft", "conflict", "C13"],
  source: "Original kit composition · native text field and explicit save actions",
  sourceUrl: "https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/text",
  usage: `"use client";

import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { useState } from "react";
import { InlineEdit, type InlineEditSaveContext, type InlineEditSaveResult, type InlineEditSnapshot } from "@evenkit/ui";

export function ProjectName({ projectId, initial, saveName }: {
  projectId: string;
  initial: InlineEditSnapshot;
  saveName: (value: string, context: InlineEditSaveContext) => Promise<InlineEditSaveResult>;
}) {
  // Mount this host with key={projectId} when selecting a different record.
  const [saved, setSaved] = useState(initial);
  return <InlineEdit
    label="Project name" name="projectName" contextKey={projectId}
    value={saved.value} revision={saved.revision}
    required maxLength={80}
    validate={value => value.trim() ? undefined : "Enter a project name."}
    onSave={saveName}
    onCommit={snapshot => setSaved(snapshot)}
  />;
}

// saveName returns { status: "saved", value, revision },
// { status: "error", message }, or { status: "conflict", value, revision }.
// Enforce revision matching on the server and respect context.signal.
// Publish controlled state only in onCommit, after the editor accepts the response.
`,
};
