"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ActionMessage, Button, FormErrorSummary, LocaleDirectionProvider, SaveIcon, StepIndicator, useComponentLabels, useLocaleDirection, type StepIndicatorItem } from "@evenkit/ui";

export interface OnboardingWizardLabels {
  title: string; submit: string; successTitle: string; successDescription: string; review: string; reviewHeading: string; noSteps: string; progress: (title: string) => string;
  recoveredTitle: string; recoveredDescription: string; resume: string; startFresh: string; cleanupTitle: string; storageTitle: string; retryCleanup: string; reload: string; cleanupRemaining: string;
  submitErrorTitle: string; submitErrorDescription: (message: string) => string; saveDraft: string; back: string; retrySubmit: string; continue: string; cancelSetup: string; cancelOperation: string;
  loading: string; saving: string; clearing: string; submitting: string;
  versionMismatch: string; loadFailed: string; saveFailed: string; removeFailed: string; cleanupFailed: string; submitFailed: string;
  dirty: string; cleanupCancelled: string; cancelled: string; saved: string; fresh: string; restored: string;
}
declare module "@evenkit/ui" { interface KitMessageCatalog { onboardingWizard: OnboardingWizardLabels } }
const defaultLabels: OnboardingWizardLabels = {
  title: "Get started", submit: "Finish setup", successTitle: "Setup complete", successDescription: "Your answers have been saved.", review: "Review", reviewHeading: "Review your answers", noSteps: "Add at least one setup step.", progress: title => `${title} progress`,
  recoveredTitle: "A saved draft is available", recoveredDescription: "Continue where you left off, or remove the saved answers and start again.", resume: "Resume draft", startFresh: "Start fresh", cleanupTitle: "Saved draft remains", storageTitle: "Draft storage unavailable", retryCleanup: "Retry draft cleanup", reload: "Reload saved draft", cleanupRemaining: "Setup is complete. The saved draft has not been removed.",
  submitErrorTitle: "Setup was not completed", submitErrorDescription: message => `${message} Your answers are available for retry.`, saveDraft: "Save draft", back: "Back", retrySubmit: "Retry setup", continue: "Continue", cancelSetup: "Cancel setup", cancelOperation: "Cancel operation",
  loading: "Looking for a saved draft…", saving: "Saving draft…", clearing: "Removing saved draft…", submitting: "Completing setup…",
  versionMismatch: "This saved draft uses a different version. Start again or load a compatible draft.", loadFailed: "The saved draft could not be loaded.", saveFailed: "The draft could not be saved. Your answers are still here.", removeFailed: "The saved draft could not be removed.", cleanupFailed: "Setup finished, but the saved draft could not be removed.", submitFailed: "Setup could not be completed. Try again.",
  dirty: "Unsaved draft changes.", cleanupCancelled: "Setup is complete. Draft cleanup was cancelled.", cancelled: "Operation cancelled. Your current answers are still here.", saved: "Draft saved. You can return to these answers later.", fresh: "Started a new draft.", restored: "Saved draft restored. Review your answers before finishing.",
};
type WizardErrorKey = "versionMismatch" | "loadFailed" | "saveFailed" | "removeFailed" | "cleanupFailed" | "submitFailed";
type WizardFailure = { key: WizardErrorKey } | { message: string };
type WizardNote = "dirty" | "cleanupCancelled" | "cancelled" | "saved" | "fresh" | "restored";
function wizardFailure(cause: unknown, key: WizardErrorKey): WizardFailure {
  return cause instanceof Error && cause.message.trim() ? { message: cause.message } : { key };
}

export interface WizardValidationError { fieldId: string; message: string }
export interface WizardStepContext<Data> {
  data: Data;
  update: (next: Data) => void;
  errors: readonly WizardValidationError[];
  disabled: boolean;
}
export interface WizardStep<Data> {
  id: string;
  title: string;
  description?: string;
  render: (context: WizardStepContext<Data>) => ReactNode;
  validate: (data: Data) => readonly WizardValidationError[];
}
export interface WizardDraft<Data> { version: number; data: Data; stepId: string; savedAt: string }
export interface WizardDraftStorage<Data> {
  /** Validate stored data at this boundary before returning it. */
  load: (context: { signal: AbortSignal }) => Promise<WizardDraft<Data> | null>;
  save: (draft: WizardDraft<Data>, context: { signal: AbortSignal }) => Promise<void>;
  clear: (context: { signal: AbortSignal }) => Promise<void>;
}
export interface OnboardingWizardProps<Data> {
  initialData: Data;
  steps: readonly WizardStep<Data>[];
  renderReview: (data: Data, editStep: (id: string) => void) => ReactNode;
  onSubmit: (data: Data, context: { signal: AbortSignal }) => Promise<void>;
  storage?: WizardDraftStorage<Data>;
  draftVersion?: number;
  title?: string;
  submitLabel?: string;
  successTitle?: string;
  successContent?: ReactNode;
  labels?: Partial<OnboardingWizardLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

const reviewId = "__review";
type PendingOperation = "loading" | "saving" | "clearing" | "submitting" | null;

/** Copyable flow block. The host owns fields, validation, persistence, and storage scope. */
export function OnboardingWizard<Data>({ initialData, steps, renderReview, onSubmit, storage, draftVersion = 1,
  title: suppliedTitle, submitLabel, successTitle, successContent, labels: overrides, dir: suppliedDir,
}: OnboardingWizardProps<Data>) {
  const labels = useComponentLabels("onboardingWizard", defaultLabels, overrides);
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const title = suppliedTitle ?? labels.title;
  const errorMessage = (error: WizardFailure) => "message" in error ? error.message : labels[error.key].trim() ? labels[error.key] : defaultLabels[error.key];
  const id = useId();
  const [data, setData] = useState(initialData);
  const [stepIndex, setStepIndex] = useState(0);
  const [visited, setVisited] = useState(0);
  const [errors, setErrors] = useState<readonly WizardValidationError[]>([]);
  const [pending, setPending] = useState<PendingOperation>(storage ? "loading" : null);
  const [recovered, setRecovered] = useState<WizardDraft<Data> | null>(null);
  const [storageError, setStorageError] = useState<WizardFailure | null>(null);
  const [submitError, setSubmitError] = useState<WizardFailure | null>(null);
  const [note, setNote] = useState<WizardNote | null>(null);
  const [complete, setComplete] = useState(false);
  const [cleanupNeeded, setCleanupNeeded] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [focusVersion, setFocusVersion] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const cancelControl = useRef<HTMLButtonElement>(null);
  const request = useRef<AbortController | null>(null);
  const submitted = useRef(false);
  const focusedVersion = useRef(0);
  const busy = pending !== null || recovered !== null;
  const reviewing = stepIndex >= steps.length;
  const step = steps[stepIndex];

  useEffect(() => {
    if (!storage) return;
    const controller = new AbortController();
    request.current?.abort(); request.current = controller;
    setPending("loading"); setStorageError(null); setRecovered(null);
    void Promise.resolve().then(() => storage.load({ signal: controller.signal })).then(draft => {
      if (controller.signal.aborted || request.current !== controller) return;
      if (draft && draft.version !== draftVersion) setStorageError({ key: "versionMismatch" });
      else setRecovered(draft);
    }, (error: unknown) => {
      if (!controller.signal.aborted && request.current === controller) setStorageError(wizardFailure(error, "loadFailed"));
    }).finally(() => { if (request.current === controller) { request.current = null; setPending(null); } });
    return () => { controller.abort(); };
  }, [storage, draftVersion, loadAttempt]);
  useEffect(() => () => { request.current?.abort(); }, []);
  useLayoutEffect(() => { if (pending && pending !== "loading") cancelControl.current?.focus(); }, [pending]);
  useLayoutEffect(() => {
    if (focusVersion === focusedVersion.current) return;
    focusedVersion.current = focusVersion;
    if (errors.length > 0) summary.current?.focus(); else heading.current?.focus();
  }, [focusVersion, errors.length]);

  function changeStep(index: number) {
    if (busy || complete) return;
    setStepIndex(index); setVisited(previous => Math.max(previous, index));
    setErrors([]); setSubmitError(null); setNote(null); setFocusVersion(value => value + 1);
  }
  function editStep(stepId: string) {
    const index = steps.findIndex(item => item.id === stepId);
    if (index >= 0 && index <= visited) changeStep(index);
  }
  function update(next: Data) { if (busy) return; setData(next); setErrors([]); setSubmitError(null); setNote("dirty"); }
  function cancel() {
    request.current?.abort(); request.current = null; setPending(null);
    setNote(submitted.current ? "cleanupCancelled" : "cancelled");
    setFocusVersion(value => value + 1);
  }
  function validateAll() {
    for (let index = 0; index < steps.length; index++) {
      const failures = steps[index]?.validate(data) ?? [];
      if (failures.length) { setStepIndex(index); setErrors(failures); setFocusVersion(value => value + 1); return false; }
    }
    return true;
  }
  async function saveDraft() {
    if (!storage || busy || complete || request.current) return;
    const controller = new AbortController(); request.current = controller;
    setPending("saving"); setStorageError(null); setNote(null);
    try {
      await storage.save({ version: draftVersion, data, stepId: step?.id ?? reviewId, savedAt: new Date().toISOString() }, { signal: controller.signal });
      if (!controller.signal.aborted && request.current === controller) setNote("saved");
    } catch (error: unknown) {
      if (!controller.signal.aborted && request.current === controller) setStorageError(wizardFailure(error, "saveFailed"));
    } finally { if (request.current === controller) { request.current = null; setPending(null); setFocusVersion(value => value + 1); } }
  }
  async function clearDraft(startFresh: boolean) {
    if (!storage || pending || request.current) return;
    const controller = new AbortController(); request.current = controller;
    setPending("clearing"); setStorageError(null);
    try {
      await storage.clear({ signal: controller.signal });
      if (controller.signal.aborted || request.current !== controller) return;
      setCleanupNeeded(false);
      if (startFresh) { setRecovered(null); setData(initialData); setStepIndex(0); setVisited(0); setErrors([]); setNote("fresh"); }
      setFocusVersion(value => value + 1);
    } catch (error: unknown) {
      if (!controller.signal.aborted && request.current === controller) setStorageError(wizardFailure(error, "removeFailed"));
    } finally { if (request.current === controller) { request.current = null; setPending(null); setFocusVersion(value => value + 1); } }
  }
  function resume() {
    if (!recovered || pending) return;
    const requested = recovered.stepId === reviewId ? steps.length : Math.max(0, steps.findIndex(item => item.id === recovered.stepId));
    const invalid = steps.findIndex((item, index) => index < requested && item.validate(recovered.data).length > 0);
    const index = invalid < 0 ? requested : invalid;
    setData(recovered.data); setStepIndex(index); setVisited(index); setRecovered(null); setStorageError(null); setErrors([]);
    setNote("restored"); setFocusVersion(value => value + 1);
  }
  async function advance() {
    if (busy || complete || submitted.current || request.current) return;
    if (!reviewing && step) {
      const failures = step.validate(data);
      setErrors(failures);
      if (failures.length) { setFocusVersion(value => value + 1); return; }
      changeStep(stepIndex + 1); return;
    }
    if (!validateAll()) return;
    const controller = new AbortController(); request.current = controller;
    setPending("submitting"); setSubmitError(null); setNote(null);
    try {
      await onSubmit(data, { signal: controller.signal });
      if (controller.signal.aborted || request.current !== controller) return;
      submitted.current = true; setComplete(true); setFocusVersion(value => value + 1);
      if (storage) {
        setPending("clearing"); setCleanupNeeded(true);
        try {
          await storage.clear({ signal: controller.signal });
          if (!controller.signal.aborted && request.current === controller) { setCleanupNeeded(false); setStorageError(null); }
        } catch (error: unknown) {
          if (!controller.signal.aborted && request.current === controller) setStorageError(wizardFailure(error, "cleanupFailed"));
        }
      }
    } catch (error: unknown) {
      if (!controller.signal.aborted && request.current === controller) { setSubmitError(wizardFailure(error, "submitFailed")); setFocusVersion(value => value + 1); }
    } finally { if (request.current === controller) { request.current = null; setPending(null); setFocusVersion(value => value + 1); } }
  }

  const indicator: StepIndicatorItem[] = [...steps.map((item, index) => ({ id: item.id, label: item.title,
    status: errors.length > 0 && index === stepIndex ? "error" as const : (complete || index < visited) && item.validate(data).length === 0 ? "complete" as const : "upcoming" as const,
  })), { id: reviewId, label: labels.review, status: complete ? "complete" : "upcoming" }];
  if (steps.length === 0) return <ActionMessage tone="error" dir={dir}>{labels.noSteps}</ActionMessage>;
  return <LocaleDirectionProvider dir={dir}><section dir={dir} className="pk-onboarding-wizard" aria-label={title}>
    <StepIndicator aria-label={labels.progress(title)} steps={indicator} currentStep={complete ? "" : step?.id ?? reviewId} onStepChange={editStep} disabled={busy || complete} />
    <header><h2 ref={heading} className="pk-wizard-heading" tabIndex={-1} id={`${id}-heading`}>{complete ? successTitle ?? labels.successTitle : reviewing ? labels.reviewHeading : step?.title}</h2>{!complete && step?.description ? <p className="pk-wizard-description">{step.description}</p> : null}</header>
    {recovered ? <ActionMessage heading={labels.recoveredTitle} actions={<><Button disabled={pending !== null} onClick={resume}>{labels.resume}</Button><Button variant="outline" disabled={pending !== null} onClick={() => { void clearDraft(true); }}>{labels.startFresh}</Button></>}>{labels.recoveredDescription}</ActionMessage> : null}
    {storageError || (complete && cleanupNeeded && pending === null) ? <ActionMessage tone="error" heading={complete ? labels.cleanupTitle : labels.storageTitle} actions={complete && cleanupNeeded ? <Button variant="outline" size="sm" disabled={pending !== null} onClick={() => { void clearDraft(false); }}>{labels.retryCleanup}</Button> : !recovered ? <Button variant="outline" size="sm" disabled={pending !== null} onClick={() => setLoadAttempt(value => value + 1)}>{labels.reload}</Button> : undefined}>{storageError ? errorMessage(storageError) : labels.cleanupRemaining}</ActionMessage> : null}
    {submitError ? <ActionMessage tone="error" heading={labels.submitErrorTitle}>{labels.submitErrorDescription(errorMessage(submitError))}</ActionMessage> : null}
    {complete ? <div>{successContent ?? <p>{labels.successDescription}</p>}</div> : <form className="pk-wizard-form" noValidate aria-labelledby={`${id}-heading`} onSubmit={event => { event.preventDefault(); void advance(); }}>
      <FormErrorSummary ref={summary} errors={errors} />
      <fieldset className="pk-wizard-fields" disabled={busy} aria-busy={pending !== null} aria-labelledby={`${id}-heading`}>{reviewing ? renderReview(data, editStep) : step?.render({ data, update, errors, disabled: busy })}</fieldset>
      <div className="pk-wizard-actions">
        <div>{storage ? <Button variant="ghost" startIcon={<SaveIcon size="sm" />} disabled={busy} onClick={() => { void saveDraft(); }}>{labels.saveDraft}</Button> : null}</div>
        <div>
          <Button variant="outline" disabled={busy || stepIndex === 0} onClick={() => changeStep(stepIndex - 1)}>{labels.back}</Button>
          <Button type="submit" disabled={busy} loading={pending === "submitting"}>{reviewing ? submitError ? labels.retrySubmit : submitLabel ?? labels.submit : labels.continue}</Button>
        </div>
      </div>
    </form>}
    <p className="pk-wizard-status" role="status">{pending ? labels[pending] : note ? labels[note] : ""}</p>
    {pending ? <div><Button ref={cancelControl} variant="outline" size="sm" onClick={cancel}>{pending === "submitting" ? labels.cancelSetup : labels.cancelOperation}</Button></div> : null}
  </section></LocaleDirectionProvider>;
}
