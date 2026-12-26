"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection, ActivityTimeline, ArrowLeftIcon, Badge, Button, DataList, DataListItem, PageHeader, PencilIcon, Tabs, TabsContent, TabsList, TabsTrigger, type ActivityGroup } from "@evenkit/ui";
import { RecordWorkflow, type WorkflowRecord, type RecordWorkflowProps } from "./record-workflow";

export interface RecordDetailLabels {
  back: string; description: string; active: string; draft: string; edit: string; sections: string; overview: string; activity: string; missing: string;
  details: (name: string) => string; saved: (name: string) => string;
}
declare module "@evenkit/ui" { interface KitMessageCatalog { recordDetail: RecordDetailLabels } }
const defaultLabels: RecordDetailLabels = {
  back: "Back to projects", description: "No description has been added.", active: "Active", draft: "Draft", edit: "Edit project", sections: "Project detail sections",
  overview: "Overview", activity: "Activity", missing: "Not provided", details: name => `${name} details`, saved: name => `${name} saved.`,
};

export interface RecordMetadata { id: string; label: string; value: ReactNode }
export interface RecordDetailProps {
  record: WorkflowRecord;
  metadata: readonly RecordMetadata[];
  activity: readonly ActivityGroup[];
  timeZone: string;
  locale?: string;
  dir?: "ltr" | "rtl";
  labels?: Partial<RecordDetailLabels>;
  workflowLabels?: RecordWorkflowProps["labels"];
  onSave: RecordWorkflowProps["onSave"];
  onBack: () => void;
  backLabel?: string;
  actions?: ReactNode;
  activityLoading?: boolean;
  activityError?: ReactNode;
  onRetryActivity?: () => void;
}

/** Copy alongside record-workflow.tsx. The host owns the record and its history. */
export function RecordDetail({ record, metadata, activity, timeZone, locale: suppliedLocale, onSave, onBack, backLabel, actions, activityLoading = false, activityError, onRetryActivity, dir: suppliedDirection, labels: overrides, workflowLabels }: RecordDetailProps) {
  const configuration = useLocale("en");
  const inheritedDirection = useLocaleDirection();
  const locale = suppliedLocale ?? configuration.locale;
  const dir = suppliedDirection ?? inheritedDirection;
  const labels = useComponentLabels("recordDetail", defaultLabels, overrides);
  const [editing, setEditing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLDivElement>(null);
  const returning = useRef(false);
  useLayoutEffect(() => { heading.current?.focus(); }, [record.id]);
  useLayoutEffect(() => { if (!editing && returning.current) { returning.current = false; editButton.current?.focus(); } }, [editing]);
  function closeEditor() { returning.current = true; setEditing(false); }
  return <LocaleDirectionProvider dir={dir}><section dir={dir} className="pk-record-detail" aria-label={labels.details(record.name)}>
    <Button className="pk-record-back" size="sm" variant="link" startIcon={<ArrowLeftIcon size="sm" />} aria-label={backLabel ?? labels.back} onClick={onBack}>{backLabel ?? labels.back}</Button>
    <PageHeader ref={heading} tabIndex={-1} headingAs="h2" title={record.name} description={record.notes || labels.description} metadata={<Badge dot tone={record.status === "active" ? "success" : "neutral"}>{record.status === "active" ? labels.active : labels.draft}</Badge>} actions={<><Button ref={editButton} aria-label={labels.edit} startIcon={<PencilIcon size="sm" />} variant="outline" onClick={() => { setResult(null); setEditing(true); }}>{labels.edit}</Button>{actions}</>} />
    <Tabs defaultValue="overview">
      <TabsList aria-label={labels.sections}><TabsTrigger value="overview">{labels.overview}</TabsTrigger><TabsTrigger value="activity">{labels.activity}</TabsTrigger></TabsList>
      <TabsContent value="overview"><DataList>{metadata.map(item => <DataListItem key={item.id} term={item.label}>{item.value ?? labels.missing}</DataListItem>)}</DataList></TabsContent>
      <TabsContent value="activity"><ActivityTimeline groups={activity} timeZone={timeZone} locale={locale} loading={activityLoading} {...(activityError === undefined ? {} : { error: activityError })} {...(onRetryActivity ? { onRetry: onRetryActivity } : {})} /></TabsContent>
    </Tabs>
    <p role="status" className="pk-settings-result">{result === null ? "" : labels.saved(result)}</p>
    {editing ? <RecordWorkflow key={record.id} {...(workflowLabels ? { labels: workflowLabels } : {})} records={[record]} initialEditId={record.id} editorOnly onEditorClose={closeEditor} onSave={async (draft, context) => { const saved = await onSave(draft, context); if (!context.signal.aborted) setResult(saved.name); return saved; }} /> : null}
  </section></LocaleDirectionProvider>;
}
