"use client";

import { useId, useRef, useState, type RefObject } from "react";
import { Button } from "./button.js";
import { ChatMarkdown } from "./chat-markdown.js";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./dialog.js";
import { TextField, TextareaField } from "./field.js";
import { Badge, Spinner } from "./feedback.js";
import { ArchiveIcon, ArrowUpIcon, CircleAlertIcon, CircleCheckIcon, ChevronDownIcon, MessageSquareTextIcon, PencilIcon, RotateCcwIcon, ShieldIcon, UserIcon, XIcon } from "./icons.js";
import { LocaleDirectionProvider, useComponentLabels, useLocaleDirection, useLocaleFormatters } from "./localization.js";
import { SelectField, type SelectOption } from "./select.js";
import { Checkbox } from "./selection-controls.js";
import { useTeamAction } from "./use-team-action.js";
import type { TeamActionContext } from "./team-admin-types.js";

export const defaultToolExecutionCardLabels = {
  approval: "Approval required", running: "Running", success: "Completed", error: "Failed", denied: "Denied", submitting: "Submitting",
  requestDetails: "Request details", approvalDescription: "Review the request before allowing this action.", errorMessage: "The action failed. You can retry it.",
  approve: "Approve", deny: "Deny", retry: "Retry action", pending: "Submitting action…",
};
export type ToolExecutionCardLabels = typeof defaultToolExecutionCardLabels;
export const defaultModelContextSelectorLabels = { model: "Model", context: "Context", empty: "No context sources available.", unavailable: (id: string) => `Unavailable source: ${id}` };
export type ModelContextSelectorLabels = typeof defaultModelContextSelectorLabels;
export const defaultAiChatWorkflowLabels = {
  feedback: "Response feedback", helpful: "Helpful", unhelpful: "Not helpful", feedbackSaved: "Feedback saved.",
  received: "Response received.", renamed: "Conversation renamed.", archived: "Conversation archived.", conversation: "Conversation", rename: "Rename",
  renameTitle: "Rename conversation", renameDescription: "Choose a title you can find later.", title: "Conversation title", cancel: "Cancel", saveTitle: "Save title", archive: "Archive",
  archiveTitle: "Archive conversation?", archiveDescription: "The conversation will be removed from your active list.", confirmArchive: "Archive conversation",
  messages: "Conversation messages", user: "You", assistant: "Assistant", editing: "Editing", editMessage: "Edit message",
  emptyTitle: "Start a conversation", emptyDescription: "Choose the context you need, then write your first message.", archivedMessage: "This conversation is archived.",
  editingTitle: "Editing a message", editingDescription: "Resending replaces this message and regenerates the response.", cancelEdit: "Cancel edit", message: "Message",
  unavailableModel: "Choose an available model before sending.", unavailableContext: "Remove unavailable context sources before sending.",
  sendFailure: (message: string) => `${message} Your message is still here.`, noModel: "No model selected",
  contextCount: (count: number, formatted: string) => `${formatted} ${count === 1 ? "context source" : "context sources"}`,
  stopped: "Stopped waiting. Your message is still here.", stop: "Stop", retry: "Retry message", resend: "Resend message", send: "Send message", waiting: "Waiting for response…",
};
export type AiChatWorkflowLabels = typeof defaultAiChatWorkflowLabels;
declare module "./localization.js" {
  interface KitMessageCatalog {
    toolExecutionCard: ToolExecutionCardLabels;
    modelContextSelector: ModelContextSelectorLabels;
    aiChatWorkflow: AiChatWorkflowLabels;
  }
}

/** The host authorizes operations, honors signal and reconciles committed work after cancellation. */
export type AiActionContext = TeamActionContext;
export type ToolExecutionStatus = "approval" | "running" | "success" | "error" | "denied";
export type ToolExecutionAction = "approve" | "deny" | "retry";
export interface ToolExecution {
  id: string;
  title: string;
  status: ToolExecutionStatus;
  /** Change when a request is replaced, even if it reuses the same ID. */
  revision?: string;
  input?: string;
  output?: string;
  error?: string;
  approvalDescription?: string;
}
export interface ToolExecutionCardProps {
  execution: ToolExecution;
  contextKey: string;
  disabled?: boolean;
  onAction?: (action: ToolExecutionAction, context: AiActionContext) => Promise<void>;
  labels?: Partial<ToolExecutionCardLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

export function ToolExecutionCard({ execution, contextKey, disabled = false, onAction, labels: overrides, dir }: ToolExecutionCardProps) {
  const labels = useComponentLabels("toolExecutionCard", defaultToolExecutionCardLabels, overrides);
  const direction = useLocaleDirection();
  const action = useTeamAction(JSON.stringify([contextKey, execution.id, execution.revision ?? ""]));
  const titleId = useId();
  const card = useRef<HTMLElement>(null);
  const busy = execution.status === "running" || action.pending;
  async function perform(value: ToolExecutionAction) {
    if (disabled || !onAction) return;
    const result = await action.run(async context => { await onAction(value, context); return { status: "success" }; });
    if (result) requestAnimationFrame(() => {
      const element = card.current;
      if (element && (element.contains(document.activeElement) || document.activeElement === document.body)) element.focus();
    });
  }
  return <LocaleDirectionProvider dir={dir}><section dir={dir ?? direction} ref={card} tabIndex={-1} className="pk-tool-execution" aria-labelledby={titleId} data-status={execution.status} data-pending={action.pending || undefined} aria-busy={busy}>
    <header><span className="pk-tool-execution-icon" aria-hidden="true">{busy ? <Spinner size="sm" aria-hidden="true" /> : execution.status === "success" ? <CircleCheckIcon size="sm" /> : execution.status === "approval" ? <ShieldIcon size="sm" /> : execution.status === "denied" ? <XIcon size="sm" /> : <CircleAlertIcon size="sm" />}</span><h4 id={titleId}>{execution.title}</h4><Badge size="sm" tone={busy ? "accent" : execution.status === "error" ? "danger" : execution.status === "success" ? "success" : execution.status === "approval" ? "warning" : "neutral"}>{execution.status === "running" ? labels.running : action.pending ? labels.submitting : labels[execution.status]}</Badge></header>
    {execution.status === "approval" && <p dir="auto">{execution.approvalDescription ?? labels.approvalDescription}</p>}
    {execution.status === "success" && execution.output !== undefined && <pre dir="auto" className="pk-tool-execution-output">{execution.output}</pre>}
    {execution.status === "error" && <p dir="auto" role="alert">{execution.error ?? labels.errorMessage}</p>}
    {execution.input !== undefined && <details><summary>{labels.requestDetails}<ChevronDownIcon size="sm" aria-hidden="true" /></summary><pre dir="auto">{execution.input}</pre></details>}
    {action.result && action.result.status !== "success" && <p dir="auto" role="alert">{action.result.message}</p>}
    {onAction && (execution.status === "approval" || execution.status === "error") && <div className="pk-ai-actions pk-tool-execution-actions">
      {execution.status === "approval" && <><Button size="sm" startIcon={<CircleCheckIcon size="sm" />} disabled={disabled || action.pending} onClick={() => void perform("approve")}>{labels.approve}</Button><Button size="sm" variant="ghost" disabled={disabled || action.pending} onClick={() => void perform("deny")}>{labels.deny}</Button></>}
      {execution.status === "error" && <Button size="sm" variant="outline" startIcon={<RotateCcwIcon size="sm" />} disabled={disabled} loading={action.pending} onClick={() => void perform("retry")}>{labels.retry}</Button>}
    </div>}
    <span className="pk-visually-hidden" role="status">{execution.status === "running" ? labels.running : action.pending ? labels.pending : labels[execution.status]}</span>
  </section></LocaleDirectionProvider>;
}

export interface ModelContextSelectorProps {
  models: readonly SelectOption[];
  modelId: string;
  onModelChange: (id: string) => void;
  contexts: readonly { id: string; label: string; disabled?: boolean }[];
  contextIds: readonly string[];
  onContextChange: (ids: string[]) => void;
  disabled?: boolean;
  labels?: Partial<ModelContextSelectorLabels>;
  dir?: "ltr" | "rtl" | "auto";
}
export function ModelContextSelector({ models, modelId, onModelChange, contexts, contextIds, onContextChange, disabled = false, labels: overrides, dir }: ModelContextSelectorProps) {
  const labels = useComponentLabels("modelContextSelector", defaultModelContextSelectorLabels, overrides);
  const direction = useLocaleDirection();
  return <LocaleDirectionProvider dir={dir}><div dir={dir ?? direction} className="pk-ai-configuration">
    <SelectField label={labels.model} options={models} value={modelId} onValueChange={onModelChange} disabled={disabled} />
    <fieldset disabled={disabled}><legend>{labels.context}</legend>{contexts.length === 0 ? <p>{labels.empty}</p> : contexts.map(source => <Checkbox key={source.id} label={source.label} disabled={!!source.disabled && !contextIds.includes(source.id)} checked={contextIds.includes(source.id)} onCheckedChange={checked => onContextChange(checked ? [...contextIds.filter(id => id !== source.id), source.id] : contextIds.filter(id => id !== source.id))} />)}
      {contextIds.filter(id => !contexts.some(source => source.id === id)).map(id => <Checkbox key={id} label={labels.unavailable(id)} checked onCheckedChange={() => onContextChange(contextIds.filter(selected => selected !== id))} />)}
    </fieldset>
  </div></LocaleDirectionProvider>;
}

export type AiMessageFeedback = "helpful" | "unhelpful" | null;
export interface AiWorkflowMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  tools?: readonly ToolExecution[];
  feedback?: AiMessageFeedback;
}
export interface AiWorkflowConversation {
  id: string;
  title: string;
  archived?: boolean;
  messages: readonly AiWorkflowMessage[];
}
export interface AiSendRequest {
  content: string;
  modelId: string;
  contextIds: readonly string[];
  /** The host replaces this message and regenerates subsequent assistant output. */
  editMessageId?: string;
}
export interface AiChatWorkflowProps extends Omit<ModelContextSelectorProps, "labels"> {
  contextKey: string;
  conversation: AiWorkflowConversation;
  onSend: (request: AiSendRequest, context: AiActionContext) => Promise<void>;
  onRename: (title: string, context: AiActionContext) => Promise<void>;
  onArchive: (context: AiActionContext) => Promise<void>;
  onFeedback: (messageId: string, value: AiMessageFeedback, context: AiActionContext) => Promise<void>;
  onToolAction: (toolId: string, action: ToolExecutionAction, context: AiActionContext) => Promise<void>;
  labels?: Partial<AiChatWorkflowLabels>;
  configurationLabels?: Partial<ModelContextSelectorLabels>;
  toolLabels?: Partial<ToolExecutionCardLabels>;
}

function MessageFeedback({ message, contextKey, onFeedback, disabled, labels }: Pick<AiChatWorkflowProps, "contextKey" | "onFeedback"> & { message: AiWorkflowMessage; disabled: boolean; labels: AiChatWorkflowLabels }) {
  const action = useTeamAction(`${contextKey}:${message.id}`);
  async function submit(value: Exclude<AiMessageFeedback, null>) {
    await action.run(async context => { await onFeedback(message.id, message.feedback === value ? null : value, context); return { status: "success" }; });
  }
  return <div className="pk-ai-feedback">
    <div className="pk-ai-actions" role="group" aria-label={labels.feedback}>
      <Button size="sm" variant="ghost" aria-pressed={message.feedback === "helpful"} disabled={disabled || action.pending} onClick={() => void submit("helpful")}>{labels.helpful}</Button>
      <Button size="sm" variant="ghost" aria-pressed={message.feedback === "unhelpful"} disabled={disabled || action.pending} onClick={() => void submit("unhelpful")}>{labels.unhelpful}</Button>
    </div>
    {action.result && <p role={action.result.status === "success" ? "status" : "alert"}>{action.result.status === "success" ? labels.feedbackSaved : action.result.message}</p>}
  </div>;
}

/** Changing account/context or conversation remounts local drafts and aborts outstanding callbacks. */
export function AiChatWorkflow(props: AiChatWorkflowProps) {
  const rootRef = useRef<HTMLElement>(null);
  return <LocaleDirectionProvider dir={props.dir}><AiChatWorkflowSession key={JSON.stringify([props.contextKey, props.conversation.id, !!props.disabled, !!props.conversation.archived])} rootRef={rootRef} {...props} /></LocaleDirectionProvider>;
}

function AiChatWorkflowSession({ conversation, contextKey, onSend, onRename, onArchive, onFeedback, onToolAction, rootRef, disabled = false, labels: overrides, configurationLabels, toolLabels, dir, ...configuration }: AiChatWorkflowProps & { rootRef: RefObject<HTMLElement | null> }) {
  const labels = useComponentLabels("aiChatWorkflow", defaultAiChatWorkflowLabels, overrides);
  const direction = useLocaleDirection();
  const { formatNumber } = useLocaleFormatters();
  const send = useTeamAction(`${contextKey}:${conversation.id}`);
  const manage = useTeamAction(`${contextKey}:${conversation.id}`);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [title, setTitle] = useState(conversation.title);
  const [notice, setNotice] = useState<"received" | "renamed" | "archived" | "stopped" | null>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const renameTrigger = useRef<HTMLButtonElement>(null);
  const archiveTrigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const locked = disabled || !!conversation.archived;
  const modelAvailable = configuration.models.some(model => model.value === configuration.modelId && !model.disabled);
  const modelLabel = configuration.models.find(model => model.value === configuration.modelId)?.label;
  const contextAvailable = configuration.contextIds.every(id => configuration.contexts.some(source => source.id === id && !source.disabled));

  async function submit() {
    if (locked || !draft.trim() || !modelAvailable || !contextAvailable) return;
    const request: AiSendRequest = { content: draft.trim(), modelId: configuration.modelId, contextIds: [...configuration.contextIds], ...(editingId ? { editMessageId: editingId } : {}) };
    const result = await send.run(async context => { await onSend(request, context); return { status: "success" }; });
    if (result?.status === "success") {
      setDraft(""); setEditingId(null); setNotice("received");
      requestAnimationFrame(() => {
        if (rootRef.current?.contains(document.activeElement) || document.activeElement === document.body) composer.current?.focus();
      });
    }
  }
  async function rename() {
    if (!title.trim() || locked) return;
    const result = await manage.run(async context => { await onRename(title.trim(), context); return { status: "success" }; });
    if (result?.status === "success") { setRenameOpen(false); setNotice("renamed"); }
  }
  async function archive() {
    if (locked) return;
    const result = await manage.run(async context => { await onArchive(context); return { status: "success" }; });
    if (result?.status === "success") { setArchiveOpen(false); setNotice("archived"); }
  }
  const manageError = manage.result && manage.result.status !== "success" ? <p role="alert">{manage.result.message}</p> : null;
  return <section dir={dir ?? direction} ref={rootRef} tabIndex={-1} className="pk-ai-workflow" aria-labelledby={titleId}>
    <header className="pk-ai-workflow-header"><div className="pk-ai-workflow-heading"><span className="pk-ai-eyebrow">{labels.conversation}</span><h3 id={titleId}>{conversation.title}</h3></div><div className="pk-ai-actions">
      <Dialog open={renameOpen} onOpenChange={open => { manage.reset(); setTitle(conversation.title); setRenameOpen(open); }}>
        <DialogTrigger asChild><Button ref={renameTrigger} variant="ghost" size="sm" startIcon={<PencilIcon size="sm" />} disabled={locked || send.pending}>{labels.rename}</Button></DialogTrigger>
        <DialogContent className="pk-ai-manage-dialog" size="sm" onCloseAutoFocus={event => { if (!renameTrigger.current?.isConnected || renameTrigger.current.disabled) { event.preventDefault(); rootRef.current?.focus(); } }}><form className="pk-ai-manage-form" onSubmit={event => { event.preventDefault(); void rename(); }}>
          <span className="pk-ai-dialog-icon" aria-hidden="true"><PencilIcon /></span>
          <DialogHeader><DialogTitle>{labels.renameTitle}</DialogTitle><DialogDescription>{labels.renameDescription}</DialogDescription></DialogHeader>
          <TextField label={labels.title} value={title} maxLength={160} required disabled={manage.pending} onChange={event => setTitle(event.target.value)} />{manageError}
          <DialogFooter><Button variant="outline" onClick={() => { manage.cancel(); setRenameOpen(false); }}>{labels.cancel}</Button><Button type="submit" loading={manage.pending} disabled={!title.trim()}>{labels.saveTitle}</Button></DialogFooter>
        </form></DialogContent>
      </Dialog>
      <Dialog open={archiveOpen} onOpenChange={open => { manage.reset(); setArchiveOpen(open); }}>
        <DialogTrigger asChild><Button ref={archiveTrigger} variant="ghost" size="sm" startIcon={<ArchiveIcon size="sm" />} disabled={locked || send.pending}>{labels.archive}</Button></DialogTrigger>
        <DialogContent className="pk-ai-manage-dialog" size="sm" onCloseAutoFocus={event => { if (!archiveTrigger.current?.isConnected || archiveTrigger.current.disabled) { event.preventDefault(); rootRef.current?.focus(); } }}><span className="pk-ai-dialog-icon" aria-hidden="true"><ArchiveIcon /></span><DialogHeader><DialogTitle>{labels.archiveTitle}</DialogTitle><DialogDescription>{labels.archiveDescription}</DialogDescription></DialogHeader>{manageError}<DialogFooter><Button variant="outline" onClick={() => { manage.cancel(); setArchiveOpen(false); }}>{labels.cancel}</Button><Button loading={manage.pending} onClick={() => void archive()}>{labels.confirmArchive}</Button></DialogFooter></DialogContent>
      </Dialog>
    </div></header>
    <ModelContextSelector {...configuration} {...(configurationLabels ? { labels: configurationLabels } : {})} disabled={locked || send.pending} />
    <ol className="pk-ai-messages" aria-label={labels.messages}>
      {conversation.messages.map(message => <li key={message.id} className="pk-ai-message" data-role={message.role} data-editing={editingId === message.id || undefined}>
        <header className="pk-ai-message-author"><span className="pk-ai-author-icon" aria-hidden="true">{message.role === "user" ? <UserIcon size="sm" /> : <MessageSquareTextIcon size="sm" />}</span><strong>{message.role === "user" ? labels.user : labels.assistant}</strong>{editingId === message.id && <Badge size="sm" tone="accent">{labels.editing}</Badge>}{message.role === "user" && <Button variant="ghost" size="sm" startIcon={<PencilIcon size="sm" />} disabled={locked || send.pending} onClick={() => { send.reset(); setEditingId(message.id); setDraft(message.content); composer.current?.focus(); }}>{labels.editMessage}</Button>}</header>
        <ChatMarkdown content={message.content} />
        {!!message.tools?.length && <div className="pk-ai-tools">{message.tools.map(tool => <ToolExecutionCard {...(toolLabels ? { labels: toolLabels } : {})} key={tool.id} execution={tool} contextKey={`${contextKey}:${conversation.id}`} disabled={locked || send.pending} onAction={(action, context) => onToolAction(tool.id, action, context)} />)}</div>}
        {message.role === "assistant" && <MessageFeedback labels={labels} message={message} contextKey={`${contextKey}:${conversation.id}`} onFeedback={onFeedback} disabled={locked || send.pending} />}
      </li>)}
    </ol>
    {conversation.messages.length === 0 && <div className="pk-ai-empty"><span aria-hidden="true"><MessageSquareTextIcon /></span><h4>{labels.emptyTitle}</h4><p>{labels.emptyDescription}</p></div>}
    {conversation.archived ? <div className="pk-ai-archived" role="status"><ArchiveIcon aria-hidden="true" /><p>{labels.archivedMessage}</p></div> : <form className="pk-ai-composer" data-editing={!!editingId || undefined} data-pending={send.pending || undefined} onSubmit={event => { event.preventDefault(); void submit(); }}>
      {editingId && <div className="pk-ai-editing-banner"><PencilIcon size="sm" aria-hidden="true" /><div><strong>{labels.editingTitle}</strong><p>{labels.editingDescription}</p></div><Button variant="ghost" size="sm" disabled={send.pending} onClick={() => { setEditingId(null); setDraft(""); send.reset(); requestAnimationFrame(() => composer.current?.focus()); }}>{labels.cancelEdit}</Button></div>}
      <TextareaField ref={composer} rows={3} label={editingId ? labels.editMessage : labels.message} value={draft} required disabled={disabled || send.pending} onChange={event => { setDraft(event.target.value); setNotice(null); }} />
      {!modelAvailable && <p role="alert">{labels.unavailableModel}</p>}
      {!contextAvailable && <p role="alert">{labels.unavailableContext}</p>}
      {send.result && send.result.status !== "success" && <p role="alert">{labels.sendFailure(send.result.message)}</p>}
      <div className="pk-ai-composer-footer"><div className="pk-ai-composer-context"><span>{modelLabel ?? labels.noModel}</span><span>{labels.contextCount(configuration.contextIds.length, formatNumber(configuration.contextIds.length))}</span></div><div className="pk-ai-actions pk-ai-composer-actions">
        {send.pending && <Button variant="outline" onClick={() => { send.cancel(); setNotice("stopped"); }}>{labels.stop}</Button>}
        <Button type="submit" startIcon={<ArrowUpIcon size="sm" />} loading={send.pending} disabled={disabled || !draft.trim() || !modelAvailable || !contextAvailable}>{send.result && send.result.status !== "success" ? labels.retry : editingId ? labels.resend : labels.send}</Button>
      </div></div>
    </form>}
    <p className="pk-ai-notice" data-pending={send.pending || undefined} role="status">{send.pending ? <><Spinner size="sm" aria-hidden="true" />{labels.waiting}</> : notice ? labels[notice] : null}</p>
  </section>;
}
