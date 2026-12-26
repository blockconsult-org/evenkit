"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Avatar, Button, FileInput, FileRow, FormSection, IconButton, Image, LocaleDirectionProvider, RotateCcwIcon, SaveStatus, TrashIcon, Undo2Icon, useComponentLabels, useLocaleDirection, useLocaleFormatters } from "@evenkit/ui";

type AvatarKind = "avatar" | "logo";
export const defaultAvatarUploadLabels = {
  label: (name: string, kind: AvatarKind) => `${name} ${kind} settings`, heading: (kind: AvatarKind): string => kind === "logo" ? "Workspace logo" : "Profile image", description: "Choose an image, then save your changes.",
  preview: (name: string, kind: AvatarKind, selected: boolean) => `${name}: ${selected ? "selected" : "saved"} ${kind}`,
  unavailablePreview: (kind: AvatarKind) => `${kind === "logo" ? "Logo" : "Avatar"} preview unavailable`,
  initials: (name: string, removed: boolean) => `${name}: ${removed ? "image marked for removal" : "image preview unavailable; showing initials"}`,
  caption: (kind: AvatarKind, state: "removed" | "selected" | "saved" | "initials") => state === "removed" ? "Removal preview" : state === "selected" ? `Selected ${kind}` : state === "saved" ? `Current ${kind}` : "Initials preview",
  removalPending: "The saved image will be removed when you save.", selectionRemoved: "Selected image removed. Undo to restore it.", selectionPending: "Save to apply this image.",
  expired: "This preview has expired. Your saved image is unchanged.", unavailable: "The saved image is unavailable. You can replace or remove it.", current: "Removing the image will show initials.", empty: "No image saved. Your initials are shown.",
  choose: (kind: AvatarKind) => `Choose ${kind}`, replace: (kind: AvatarKind) => `Replace ${kind}`, hint: (size: string) => `PNG, JPEG, WebP, GIF or AVIF. Up to ${size}.`, selected: "Selected image", ready: "Ready to save",
  undo: "Undo removal", remove: (kind: AvatarKind) => `Remove ${kind}`, refresh: "Refresh preview", cancelled: "Save cancelled. Your changes are still here.",
  unconfirmed: "The saved image could not be confirmed. Refresh your account before retrying.", failed: "The image could not be saved. Your changes are still here.",
  saved: (kind: AvatarKind) => `${kind === "logo" ? "Logo" : "Avatar"} saved.`, removed: (kind: AvatarKind) => `${kind === "logo" ? "Logo" : "Avatar"} removed.`,
  saving: (kind: AvatarKind) => `Saving ${kind}…`, unsavedRemoval: "Removal is not saved yet.", dirty: "You have unsaved changes.", clean: "No changes to save.", reset: "Reset changes", cancel: "Cancel save", retry: "Retry save", save: (kind: AvatarKind) => `Save ${kind}`,
};
export type AvatarUploadLabels = typeof defaultAvatarUploadLabels;
declare module "@evenkit/ui" { interface KitMessageCatalog { avatarUploadBlock: AvatarUploadLabels } }

export const avatarImageTypes = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"] as const;
export type AvatarImageType = typeof avatarImageTypes[number];
export interface AvatarValue {
  /** Stable application asset ID; never use a filename as the identity. */
  id: string;
  name: string;
  mimeType: AvatarImageType;
  src?: string;
  previewState?: "available" | "expired" | "unavailable";
}
export type AvatarSaveChange = { kind: "replace"; file: File } | { kind: "remove" };
export interface AvatarUploadProps {
  ownerId: string;
  name: string;
  value: AvatarValue | null;
  /** Change after an authoritative update, even if the asset ID is unchanged. */
  revision?: string | number;
  kind?: AvatarKind;
  maxBytes?: number;
  disabled?: boolean;
  onSave: (change: AvatarSaveChange, context: { ownerId: string; previous: AvatarValue | null; signal: AbortSignal }) => Promise<AvatarValue | null>;
  onSaved?: (value: AvatarValue | null) => void;
  /** Refresh application-owned URLs by updating value. */
  onRefreshPreview?: () => void;
  labels?: Partial<AvatarUploadLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

/** Copy this block into your app. Your save callback owns validation and transfers. */
export function AvatarUpload(props: AvatarUploadProps) {
  const direction = useLocaleDirection();
  const root = useRef<HTMLDivElement>(null);
  const focused = useRef(false);
  const acknowledgement = useRef<{ key: string; state: "saved" | "removed" } | null>(null);
  const key = identity(props.ownerId, props.revision, props.value);
  useLayoutEffect(() => {
    if (acknowledgement.current?.key !== key) acknowledgement.current = null;
    if (focused.current) root.current?.querySelector<HTMLInputElement>('input[type="file"]')?.focus();
  }, [key]);
  return <LocaleDirectionProvider dir={props.dir}><div dir={props.dir ?? direction} ref={root} onFocusCapture={() => { focused.current = true; }} onBlurCapture={event => { focused.current = event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget); }}><AvatarUploadForm key={key} {...props}
    savedState={acknowledgement.current?.key === key ? acknowledgement.current.state : null}
    onSaved={next => {
      acknowledgement.current = { key: identity(props.ownerId, props.revision, next), state: next ? "saved" : "removed" };
      props.onSaved?.(next);
    }} /></div></LocaleDirectionProvider>;
}

function identity(ownerId: string, revision: AvatarUploadProps["revision"], value: AvatarValue | null) {
  return JSON.stringify([ownerId, revision, value?.id, value?.name, value?.mimeType, value?.src, value?.previewState]);
}

function useLocalPreview(file: File | null) {
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);
  useEffect(() => {
    if (!file) return;
    let url: string;
    try { url = URL.createObjectURL(file); }
    catch { return; }
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return preview?.file === file ? preview.url : undefined;
}

function AvatarUploadForm({ ownerId, name, value, kind = "avatar", maxBytes = 5 * 1024 * 1024, disabled = false, onSave, onSaved, onRefreshPreview, savedState, labels: overrides }: AvatarUploadProps & { savedState: "saved" | "removed" | null }) {
  const labels = useComponentLabels("avatarUploadBlock", defaultAvatarUploadLabels, overrides);
  const { formatFileSize } = useLocaleFormatters();
  const [saved, setSaved] = useState(value);
  const [draft, setDraft] = useState<AvatarSaveChange | null>(null);
  const [beforeRemoval, setBeforeRemoval] = useState<AvatarSaveChange | null>(null);
  const [pending, setPending] = useState(false);
  const [pickerRevision, setPickerRevision] = useState(0);
  const [error, setError] = useState<{ kind: "host"; message: string } | { kind: "failed" | "unconfirmed" } | null>(null);
  const [note, setNote] = useState<"saved" | "removed" | "cancelled" | null>(savedState);
  const request = useRef<AbortController | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const focusAfterChange = useRef<"picker" | "undo" | null>(null);
  const file = draft?.kind === "replace" ? draft.file : beforeRemoval?.kind === "replace" ? beforeRemoval.file : null;
  const localPreview = useLocalPreview(file);
  const removed = draft?.kind === "remove";
  const dirty = Boolean(draft && (!removed || saved));
  const selected = draft?.kind === "replace" ? draft.file : null;
  const current = removed ? null : saved;
  const src = selected ? localPreview : current?.previewState !== "expired" && current?.previewState !== "unavailable" && avatarImageTypes.includes(current?.mimeType as AvatarImageType) ? current?.src : undefined;
  const previewLabel = labels.preview(name, kind, Boolean(selected));
  useLayoutEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  useLayoutEffect(() => {
    if (pending) cancel.current?.focus();
    else if (focusAfterChange.current) {
      (focusAfterChange.current === "undo" ? undo.current : picker.current)?.focus();
      focusAfterChange.current = null;
    }
  }, [pending, draft]);

  function clearFeedback() { setError(null); setNote(null); }
  function remove() {
    if (pending || disabled || removed) return;
    setBeforeRemoval(draft); setDraft({ kind: "remove" }); setPickerRevision(current => current + 1); clearFeedback(); focusAfterChange.current = "undo";
  }
  function reset() {
    request.current?.abort(); request.current = null;
    setPending(false); setDraft(null); setBeforeRemoval(null); setPickerRevision(current => current + 1); clearFeedback();
    focusAfterChange.current = "picker";
  }
  function cancelSave() {
    request.current?.abort(); request.current = null;
    setPending(false); setNote("cancelled"); focusAfterChange.current = "picker";
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !dirty || pending || request.current || disabled) return;
    const change = draft;
    const controller = new AbortController();
    let completed: { value: AvatarValue | null } | null = null;
    request.current = controller; setPending(true); clearFeedback();
    try {
      const result = await onSave(change, { ownerId, previous: saved, signal: controller.signal });
      if (controller.signal.aborted || request.current !== controller) return;
      if (change.kind === "remove" ? result !== null : !result?.id || !avatarImageTypes.includes(result.mimeType)) {
        setError({ kind: "unconfirmed" }); return;
      }
      setSaved(result); setDraft(null); setBeforeRemoval(null);
      setNote(change.kind === "remove" ? "removed" : "saved");
      completed = { value: result };
    } catch (failure: unknown) {
      if (controller.signal.aborted || request.current !== controller) return;
      setError(failure instanceof Error && failure.message.trim() ? { kind: "host", message: failure.message } : { kind: "failed" });
    } finally {
      if (request.current === controller) {
        request.current = null;
        if (cancel.current === document.activeElement) focusAfterChange.current = "picker";
        setPending(false);
      }
    }
    if (completed) onSaved?.(completed.value);
  }
  const errorText = error?.kind === "host" ? error.message : error ? labels[error.kind] : "";
  const noteText = note === "cancelled" ? labels.cancelled : note ? labels[note](kind) : "";
  return <form className="pk-avatar-upload" data-kind={kind} aria-label={labels.label(name, kind)} onSubmit={event => { void save(event); }} onReset={event => { event.preventDefault(); reset(); }}>
    <FormSection className="pk-avatar-upload-section" heading={labels.heading(kind)} description={labels.description}>
      <div className="pk-avatar-upload-editor">
        <figure className="pk-avatar-upload-stage" data-changed={Boolean(draft) || undefined}>
          <div className="pk-avatar-upload-visual">
            {src ? <Image className="pk-avatar-upload-image" src={src} alt={previewLabel} aspectRatio={1} fit={kind === "logo" ? "contain" : "cover"} loading="eager" retryable={false} fallback={labels.unavailablePreview(kind)} /> : <Avatar name={name} size="lg" aria-label={labels.initials(name, removed)} />}
          </div>
          <figcaption>{labels.caption(kind, removed ? "removed" : selected ? "selected" : saved ? "saved" : "initials")}</figcaption>
        </figure>
        <div className="pk-avatar-upload-content">
          <div className="pk-avatar-upload-copy"><strong>{name}</strong><p>{removed ? saved ? labels.removalPending : labels.selectionRemoved : selected ? labels.selectionPending : saved?.previewState === "expired" ? labels.expired : saved && !src ? labels.unavailable : saved ? labels.current : labels.empty}</p></div>
          <FileInput key={pickerRevision} ref={picker} label={labels.choose(kind)} name={kind} accept={avatarImageTypes.join(",")} multiple={false} maxFiles={1} maxBytes={maxBytes} files={selected ? [selected] : []} disabled={pending || disabled}
            chooseLabel={saved || selected ? labels.replace(kind) : labels.choose(kind)}
            hint={labels.hint(formatFileSize(maxBytes, { base: 1024 }))}
            onFilesSelected={({ accepted }) => { const next = accepted[0]; if (next) { setDraft({ kind: "replace", file: next }); setBeforeRemoval(null); clearFeedback(); } }} />
          {selected ? <ul className="pk-avatar-upload-files" aria-label={labels.selected}><FileRow name={selected.name} sizeBytes={selected.size} fileType={selected.type} state="ready" labels={{ state: () => labels.ready }} /></ul> : null}
          <div className="pk-avatar-upload-actions">
            {removed ? <Button ref={undo} startIcon={<Undo2Icon size="sm" />} size="sm" variant="outline" disabled={pending || disabled} onClick={() => { setDraft(beforeRemoval); setBeforeRemoval(null); clearFeedback(); focusAfterChange.current = "picker"; }}>{labels.undo}</Button> : saved || selected ? <Button startIcon={<TrashIcon size="sm" />} size="sm" variant="ghost" disabled={pending || disabled} onClick={remove}>{labels.remove(kind)}</Button> : null}
            {!selected && saved && !removed && onRefreshPreview ? <Button startIcon={<RotateCcwIcon size="sm" />} size="sm" variant="ghost" disabled={pending || disabled} onClick={onRefreshPreview}>{labels.refresh}</Button> : null}
          </div>
        </div>
      </div>
    </FormSection>
    <footer className="pk-avatar-upload-footer">
      <SaveStatus state={error ? "error" : pending ? "saving" : dirty ? "dirty" : note ? "saved" : "idle"} role={error ? "alert" : "status"}>{errorText || (pending ? labels.saving(kind) : noteText || (dirty ? removed ? labels.unsavedRemoval : labels.dirty : labels.clean))}</SaveStatus>
      <div className="pk-avatar-upload-save-actions">
        <IconButton label={labels.reset} type="reset" variant="ghost" disabled={pending || disabled || !draft}><RotateCcwIcon /></IconButton>
        {pending ? <Button ref={cancel} variant="outline" onClick={cancelSave}>{labels.cancel}</Button> : null}
        <Button type="submit" loading={pending} disabled={disabled || (!dirty && !pending)}>{error ? labels.retry : labels.save(kind)}</Button>
      </div>
    </footer>
  </form>;
}
