"use client";

import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Badge, Button, FormActions, FormSection, LocaleDirectionProvider, SaveStatus, Switch, useComponentLabels, useLocaleDirection } from "@evenkit/ui";

export interface NotificationPreferencesLabels {
  title: string; description: string; viewOnly: string; managed: string; required: string; unavailable: string; channels: string; empty: string;
  save: string; retry: string; reset: string; cancel: string; saving: string; dirty: string; idle: string;
  updated: string; cancelled: string; resetNotice: string; saved: string; invalidResponse: string; failed: string;
  channelName: (category: string, channel: string) => string;
}
declare module "@evenkit/ui" { interface KitMessageCatalog { notificationPreferences: NotificationPreferencesLabels } }
const defaultLabels: NotificationPreferencesLabels = {
  title: "Notification preferences", description: "Choose how you receive updates for each category.", viewOnly: "View only", managed: "Managed", required: "Required", unavailable: "Unavailable", channels: "Delivery channels", empty: "No notification preferences are available.",
  save: "Save preferences", retry: "Retry save", reset: "Reset changes", cancel: "Cancel save", saving: "Saving notification preferences…", dirty: "You have unsaved changes.", idle: "No changes to save.",
  updated: "Preferences updated. Review the current choices before saving.", cancelled: "Save cancelled. Your changes are still here.", resetNotice: "Changes reset to the saved preferences.", saved: "Notification preferences saved.", invalidResponse: "The saved preferences did not match the available choices. Retry or reload your settings.", failed: "Preferences could not be saved. Your changes are still here.",
  channelName: (category, channel) => `${category}: ${channel}`,
};
type PreferenceNote = "updated" | "cancelled" | "resetNotice" | "saved";
type PreferenceFailure = { key: "invalidResponse" | "failed" } | { message: string };
class InvalidPreferencesResponseError extends Error {}

export interface NotificationChannel { id: string; label: string; description?: string; unavailable?: string }
export interface NotificationPreferencePolicy {
  /** Required delivery is always on. Supply the reason shown beside the control. */
  required?: string;
  readOnlyReason?: string;
  /** Delivery availability is host-owned; an unavailable choice retains its saved value. */
  unavailable?: string;
}
export interface NotificationCategory {
  id: string;
  label: string;
  description?: string;
  readOnlyReason?: string;
  policies?: Readonly<Record<string, NotificationPreferencePolicy>>;
}
export type NotificationPreferenceValue = Readonly<Record<string, Readonly<Record<string, boolean>>>>;
export interface NotificationPreferenceContext { contextKey: string; revision: string | number; signal: AbortSignal }
export interface NotificationPreferencesProps {
  /** Change when the account or workspace changes. */
  contextKey: string;
  /** Increment for a replacement server snapshot, including updates from another device. */
  revision: string | number;
  channels: readonly NotificationChannel[];
  categories: readonly NotificationCategory[];
  value: NotificationPreferenceValue;
  readOnlyReason?: string;
  label?: string;
  description?: string;
  /** Return saved values. Do not commit local host state here; use onSaved. */
  onSave: (draft: NotificationPreferenceValue, context: NotificationPreferenceContext) => Promise<NotificationPreferenceValue>;
  /** Called only while the request's context, schema, policy and revision still match. */
  onSaved?: (value: NotificationPreferenceValue, context: NotificationPreferenceContext) => void;
  labels?: Partial<NotificationPreferencesLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

function normalize(value: NotificationPreferenceValue, categories: readonly NotificationCategory[], channels: readonly NotificationChannel[]): NotificationPreferenceValue {
  return Object.fromEntries(categories.map(category => [category.id, Object.fromEntries(channels.map(channel => [channel.id, Boolean(category.policies?.[channel.id]?.required) || value[category.id]?.[channel.id] === true]))]));
}

/** Copyable presentation block. Applications own storage, delivery and authorization. */
export function NotificationPreferences({ contextKey, revision, channels, categories, value, readOnlyReason,
  label, description, onSave, onSaved, labels: overrides, dir: suppliedDir }: NotificationPreferencesProps) {
  const labels = useComponentLabels("notificationPreferences", defaultLabels, overrides);
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const scope = JSON.stringify([contextKey, revision, channels, categories, readOnlyReason]);
  const descriptionId = useId();
  const [saved, setSaved] = useState(() => normalize(value, categories, channels));
  const [draft, setDraft] = useState(saved);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<PreferenceFailure | null>(null);
  const [note, setNote] = useState<PreferenceNote | null>(null);
  const errorText = error === null ? "" : "message" in error ? error.message : labels[error.key].trim() ? labels[error.key] : defaultLabels[error.key];
  const request = useRef<AbortController | null>(null);
  const committedScope = useRef(scope);
  const latestSavedCallback = useRef(onSaved);
  const saveButton = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const focusedControl = useRef<HTMLElement | null>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const editable = !readOnlyReason && categories.some(category => !category.readOnlyReason && channels.some(channel => {
    const policy = category.policies?.[channel.id];
    return !channel.unavailable && !policy?.required && !policy?.readOnlyReason && !policy?.unavailable;
  }));

  // Layout cleanup invalidates ignored-abort promises before another context can commit.
  useLayoutEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  useLayoutEffect(() => {
    latestSavedCallback.current = onSaved;
    if (committedScope.current === scope) return;
    committedScope.current = scope;
    request.current?.abort(); request.current = null;
    if (cancelButton.current === document.activeElement) saveButton.current?.focus();
    if (focusedControl.current && !focusedControl.current.isConnected && document.activeElement === document.body) saveButton.current?.focus();
    const next = normalize(value, categories, channels);
    setSaved(next); setDraft(next); setPending(false); setError(null);
    setNote("updated");
  }, [scope, value, categories, channels, onSaved]);

  function cancel() {
    request.current?.abort(); request.current = null;
    if (cancelButton.current === document.activeElement) saveButton.current?.focus();
    setPending(false); setError(null); setNote("cancelled");
  }
  function reset() {
    if (pending || !dirty) return;
    setDraft(saved); setError(null); setNote("resetNotice");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current || !dirty || !editable) return;
    const controller = new AbortController();
    request.current = controller;
    const context = { contextKey, revision, signal: controller.signal };
    const submitted = normalize(draft, categories, channels);
    setPending(true); setError(null); setNote(null);
    try {
      const result = await onSave(submitted, context);
      if (controller.signal.aborted || request.current !== controller || committedScope.current !== scope) return;
      for (const category of categories) for (const channel of channels) {
        const received = result[category.id]?.[channel.id];
        const policy = category.policies?.[channel.id];
        const locked = category.readOnlyReason || channel.unavailable || policy?.required || policy?.readOnlyReason || policy?.unavailable;
        if (typeof received !== "boolean" || (locked && received !== submitted[category.id]?.[channel.id])) {
          throw new InvalidPreferencesResponseError();
        }
      }
      const next = normalize(result, categories, channels);
      latestSavedCallback.current?.(next, context);
      setSaved(next); setDraft(next); setNote("saved");
    } catch (failure: unknown) {
      if (controller.signal.aborted || request.current !== controller || committedScope.current !== scope) return;
      setError(failure instanceof InvalidPreferencesResponseError ? { key: "invalidResponse" } : failure instanceof Error && failure.message.trim() ? { message: failure.message } : { key: "failed" });
    } finally {
      if (request.current === controller && committedScope.current === scope) {
        request.current = null;
        if (cancelButton.current === document.activeElement) saveButton.current?.focus();
        setPending(false);
      }
    }
  }

  return <LocaleDirectionProvider dir={dir}><form dir={dir} className="pk-notification-preferences" aria-label={label ?? labels.title} onSubmit={event => { void submit(event); }} onReset={event => { event.preventDefault(); reset(); }}
    onFocusCapture={event => { if (event.target instanceof HTMLElement) focusedControl.current = event.target; }}
    onBlurCapture={event => {
      if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) focusedControl.current = null;
      else if (!event.relatedTarget) {
        const previous = focusedControl.current;
        queueMicrotask(() => {
          if (focusedControl.current === previous && previous?.isConnected && !previous.contains(document.activeElement)) focusedControl.current = null;
        });
      }
    }}>
    <FormSection className="pk-notification-preference-section" heading={label ?? labels.title} description={description ?? labels.description}>
      {readOnlyReason ? <p className="pk-notification-preference-access"><Badge size="sm">{labels.viewOnly}</Badge><span>{readOnlyReason}</span></p> : null}
      {channels.some(channel => channel.description) ? <dl className="pk-notification-preference-guide" aria-label={labels.channels}>{channels.map((channel, index) => channel.description ? <div key={channel.id}>
        <dt>{channel.label}</dt><dd id={`${descriptionId}-${index}`}>{channel.description}</dd>
      </div> : null)}</dl> : null}
      {categories.length === 0 || channels.length === 0 ? <p className="pk-settings-note">{labels.empty}</p> : <div className="pk-notification-preference-categories">{categories.map(category => <fieldset className="pk-notification-preference-category" key={category.id}>
        <legend className="pk-visually-hidden">{category.label}</legend>
        <div className="pk-notification-preference-category-body">
          <div className="pk-notification-preference-category-heading">
            <h3>{category.label}</h3>
            {category.description ? <p>{category.description}</p> : null}
            {category.readOnlyReason ? <p>{category.readOnlyReason}</p> : null}
          </div>
          <div className="pk-notification-preference-channels">{channels.map((channel, channelIndex) => {
            const policy = category.policies?.[channel.id];
            const reason = readOnlyReason || category.readOnlyReason || policy?.required || policy?.readOnlyReason || policy?.unavailable || channel.unavailable;
            const policyLabel = readOnlyReason ? labels.viewOnly : category.readOnlyReason ? labels.managed : policy?.required ? labels.required : policy?.readOnlyReason ? labels.managed : policy?.unavailable || channel.unavailable ? labels.unavailable : null;
            return <div key={channel.id} className="pk-notification-preference-option" data-locked={Boolean(reason) || undefined}>
              <Switch label={channel.label} aria-label={labels.channelName(category.label, channel.label)} checked={draft[category.id]?.[channel.id] === true}
                aria-disabled={Boolean(reason) || pending || undefined} controlSize="md"
                aria-describedby={channel.description ? `${descriptionId}-${channelIndex}` : undefined}
                hint={reason ? <><Badge size="sm" variant="outline">{policyLabel}</Badge><span>{reason}</span></> : undefined}
                onCheckedChange={checked => {
                  if (reason || request.current) return;
                  setDraft(current => ({ ...current, [category.id]: { ...current[category.id], [channel.id]: checked } }));
                  setError(null); setNote(null);
                }} />
            </div>;
          })}</div>
        </div>
      </fieldset>)}</div>}
    </FormSection>
    <div className="pk-notification-preference-footer">
      <SaveStatus state={error ? "error" : pending ? "saving" : note === "saved" ? "saved" : dirty ? "dirty" : "idle"}
        role={error ? "alert" : "status"}>{errorText || (pending ? labels.saving : note ? labels[note] : dirty ? labels.dirty : labels.idle)}</SaveStatus>
      <FormActions>
        <Button ref={saveButton} type="submit" aria-disabled={pending || !dirty || !editable || undefined} aria-busy={pending || undefined}>{error ? labels.retry : labels.save}</Button>
        <Button type="reset" variant="ghost" aria-disabled={pending || !dirty || undefined}>{labels.reset}</Button>
        {pending ? <Button ref={cancelButton} variant="outline" onClick={cancel}>{labels.cancel}</Button> : null}
      </FormActions>
    </div>
  </form></LocaleDirectionProvider>;
}
