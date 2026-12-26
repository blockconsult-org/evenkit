"use client";

import { useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Button } from "./button.js";
import { ActionMessage, Badge, Spinner } from "./feedback.js";
import { CheckIcon, XIcon } from "./icons.js";
import { CompassIcon } from "./icons-travel.js";
import { classes } from "./classes.js";
import { GuidedTour, type GuidedTourLabels, type TourStep } from "./product-onboarding-tour.js";
import { normalizeOnboardingProgress, type OnboardingProgress } from "./product-onboarding-model.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";

export * from "./product-onboarding-model.js";
export * from "./product-onboarding-tour.js";

export interface SetupChecklistItem {
  id: string;
  title: string;
  description?: ReactNode;
  help?: ReactNode;
  actionLabel: string;
  /** Host-confirmed state overrides persisted local completion. */
  completed?: boolean;
  disabled?: boolean;
}
export interface ProductOnboardingLabels {
  title: string; description: string; startTour: string; resumeTour: string; restartTour: string;
  dismiss: string; show: string; complete: string; restart: string; saved: string; storageError: string; cancel: string;
  nextStep?: string; completedTitle?: string; continueDescription?: string;
  tourTitle?: string; tourDescription?: string; tourCompleted?: string;
  resumeAt?: (title: string) => string;
  help: (title: string, locale?: string) => string;
  progress: (complete: number, total: number, locale?: string) => string;
}
export interface ProductOnboardingMessages extends ProductOnboardingLabels { failed: string }
declare module "./localization.js" { interface KitMessageCatalog { productOnboarding: ProductOnboardingMessages } }
const defaults: ProductOnboardingMessages = {
  title: "Set up your workspace", description: "Complete the steps below to prepare your workspace.", nextStep: "Up next",
  startTour: "Take a tour", resumeTour: "Resume tour", restartTour: "Take the tour again", dismiss: "Hide checklist", show: "Show setup checklist",
  complete: "Complete", restart: "Reset local progress", saved: "Your setup checklist is complete.", cancel: "Cancel action",
  storageError: "Progress could not be saved on this device. You can keep working in this session.",
  failed: "This step could not be completed. Try again.",
  completedTitle: "Setup complete", continueDescription: "Continue with the next unfinished step.",
  tourTitle: "Workspace tour", tourDescription: "See the main areas of your workspace.", tourCompleted: "Tour complete. You can take it again any time.",
  resumeAt: title => `Continue at: ${title}`,
  help: (title, locale = "en-US") => `Help with ${title.toLocaleLowerCase(locale)}`, progress: (complete, total, locale = "en-US") => `${complete.toLocaleString(locale)} of ${total.toLocaleString(locale)} steps complete`,
};

export interface ContextualHelpProps extends Omit<ComponentPropsWithoutRef<"details">, "title"> { label: string; children: ReactNode }
export function ContextualHelp({ label, children, className, ...props }: ContextualHelpProps) {
  return <details {...props} className={classes("pk-contextual-help", className)}><summary>{label}</summary><div>{children}</div></details>;
}

export interface ProductOnboardingProps extends Omit<ComponentPropsWithoutRef<"section">, "children" | "title" | "onProgress"> {
  contextKey: string;
  items: readonly SetupChecklistItem[];
  tourSteps?: readonly TourStep[];
  /** Include account ID and schema/content revision. No personal data is stored. */
  storageKey?: string;
  initialProgress?: OnboardingProgress;
  /** Return true only after the application has confirmed completion; false can open another page. */
  onAction: (id: string, context: { signal: AbortSignal }) => Promise<boolean>;
  onProgressChange?: (progress: OnboardingProgress) => void;
  labels?: Partial<ProductOnboardingMessages>;
  tourLabels?: Partial<GuidedTourLabels>;
}

export function ProductOnboarding(props: ProductOnboardingProps) { return <LocaleDirectionProvider dir={props.dir}><OnboardingSession key={JSON.stringify([props.contextKey, props.storageKey])} {...props} /></LocaleDirectionProvider>; }

function OnboardingSession({ contextKey, items, tourSteps = [], storageKey, initialProgress, onAction, onProgressChange, labels, tourLabels, className, ...props }: ProductOnboardingProps) {
  const text = useComponentLabels("productOnboarding", defaults, labels);
  const { locale } = useLocale();
  const dir = useLocaleDirection();
  const id = useId();
  const itemIds = items.map(item => item.id);
  const stepIds = tourSteps.map(step => step.id);
  const normalize = (value: unknown) => normalizeOnboardingProgress(value, itemIds, stepIds);
  const [progress, setProgress] = useState(() => normalize(initialProgress));
  const [ready, setReady] = useState(!storageKey);
  const [storageError, setStorageError] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; message?: string } | null>(null);
  const request = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const showButton = useRef<HTMLButtonElement>(null);
  const itemHeadings = useRef(new Map<string, HTMLHeadingElement>());
  const itemActions = useRef(new Map<string, HTMLButtonElement>());
  const callback = useRef(onProgressChange);
  callback.current = onProgressChange;
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const normalizer = useRef(normalize);
  normalizer.current = normalize;
  const initial = useRef(initialProgress);

  useEffect(() => {
    if (storageKey) {
      try {
        const saved = localStorage.getItem(storageKey);
        setProgress(normalizer.current(saved && saved.length <= 100_000 ? JSON.parse(saved) : initial.current));
      } catch { setStorageError(true); }
    }
    setReady(true);
    return () => { request.current?.abort(); request.current = null; };
  }, [contextKey, storageKey]);

  function update(next: Partial<OnboardingProgress>) {
    const value = normalizer.current({ ...progressRef.current, ...next });
    progressRef.current = value;
    setProgress(value);
    if (storageKey) {
      try { localStorage.setItem(storageKey, JSON.stringify(value)); setStorageError(false); }
      catch { setStorageError(true); }
    }
    callback.current?.(value);
  }
  function complete(item: SetupChecklistItem) { return item.completed ?? progress.completedIds.includes(item.id); }
  const completed = items.filter(complete).length;
  const allComplete = items.length > 0 && completed === items.length;
  const currentTourStep = tourSteps.find(step => step.id === progress.tourStepId);
  const canResumeTour = progress.tourStepId !== tourSteps[0]?.id && !!currentTourStep;
  const nextItem = items.find(item => !complete(item) && !item.disabled);
  const activeId = pending ?? nextItem?.id;
  const percentage = items.length ? Math.round(completed / items.length * 100) : 0;
  async function run(item: SetupChecklistItem) {
    if (request.current || item.disabled || complete(item)) return;
    const controller = new AbortController(); request.current = controller;
    const trigger = document.activeElement;
    setPending(item.id); setError(null);
    try {
      const done = await onAction(item.id, { signal: controller.signal });
      if (controller.signal.aborted || request.current !== controller) return;
      if (done) {
        update({ completedIds: [...progressRef.current.completedIds, item.id] });
        requestAnimationFrame(() => {
          if (document.activeElement === trigger || (trigger instanceof HTMLElement && !trigger.isConnected && document.activeElement === document.body)) itemHeadings.current.get(item.id)?.focus();
        });
      }
    } catch (error: unknown) {
      if (!controller.signal.aborted && request.current === controller) setError({ id: item.id, ...(error instanceof Error && error.message.trim() ? { message: error.message } : {}) });
    } finally {
      if (request.current === controller) { request.current = null; setPending(null); }
    }
  }
  if (!ready) return <section {...props} dir={props.dir ?? dir} className={classes("pk-product-onboarding", className)} aria-busy="true"><p role="status">{text.title}</p></section>;
  if (progress.dismissed) return <section {...props} dir={props.dir ?? dir} className={classes("pk-product-onboarding", className)}><Button ref={showButton} variant="outline" onClick={() => { update({ dismissed: false }); requestAnimationFrame(() => heading.current?.focus()); }}>{text.show}</Button></section>;
  return <section {...props} dir={props.dir ?? dir} className={classes("pk-product-onboarding", className)} aria-labelledby={`${id}-title`}>
    <div className="pk-onboarding-summary" data-complete={allComplete || undefined}><header className="pk-onboarding-header"><div>{allComplete ? <span className="pk-onboarding-complete-symbol" aria-hidden="true"><CheckIcon /></span> : null}<h2 id={`${id}-title`} ref={heading} tabIndex={-1}>{allComplete ? text.completedTitle : text.title}</h2><p>{allComplete ? text.saved : completed > 0 ? text.continueDescription : text.description}</p></div><Button className="pk-onboarding-dismiss" variant="ghost" size="sm" startIcon={<XIcon />} aria-label={text.dismiss} title={text.dismiss} disabled={pending !== null} onClick={() => { update({ dismissed: true }); requestAnimationFrame(() => showButton.current?.focus()); }}>{text.dismiss}</Button></header>
    <div className="pk-onboarding-progress"><div className="pk-onboarding-progress-label"><span role="status">{text.progress(completed, items.length, locale)}</span><span className="pk-onboarding-progress-percent" aria-hidden="true">{new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(percentage / 100)}</span></div><progress aria-label={text.title} max={Math.max(1, items.length)} value={completed} />{nextItem ? <p className="pk-onboarding-next"><span>{text.nextStep}</span><strong>{nextItem.title}</strong></p> : null}</div></div>
    {storageError ? <ActionMessage tone="warning">{text.storageError}</ActionMessage> : null}
    <ol className="pk-setup-checklist">{items.map((item, index) => <li key={item.id} data-complete={complete(item) || undefined} data-state={complete(item) ? "complete" : pending === item.id ? "pending" : activeId === item.id ? "current" : "upcoming"} aria-busy={pending === item.id || undefined}>
      <span className="pk-setup-marker" aria-hidden="true">{complete(item) ? <CheckIcon size="sm" /> : pending === item.id ? <Spinner size="sm" aria-hidden="true" /> : (index + 1).toLocaleString(locale)}</span>
      <div className="pk-setup-item-content"><div className="pk-setup-item-heading"><h3 tabIndex={-1} ref={element => { if (element) itemHeadings.current.set(item.id, element); else itemHeadings.current.delete(item.id); }}>{item.title}</h3>{complete(item) ? <Badge tone="success">{text.complete}</Badge> : null}</div>{item.description ? <div className="pk-setup-description">{item.description}</div> : null}
        {item.help ? <ContextualHelp label={text.help(item.title, locale)}>{item.help}</ContextualHelp> : null}
        {error?.id === item.id ? <ActionMessage tone="error">{error.message ?? text.failed}</ActionMessage> : null}
      </div>
      {complete(item) ? null : <div className="pk-setup-item-actions"><Button ref={element => { if (element) itemActions.current.set(item.id, element); else itemActions.current.delete(item.id); }} variant={activeId === item.id ? "primary" : "outline"} size="sm" disabled={item.disabled || pending !== null} loading={pending === item.id} onClick={() => void run(item)}>{item.actionLabel}</Button>
        {pending === item.id ? <Button variant="ghost" onClick={() => { request.current?.abort(); request.current = null; setPending(null); requestAnimationFrame(() => itemActions.current.get(item.id)?.focus()); }}>{text.cancel}</Button> : null}</div>}
    </li>)}</ol>
    <footer className="pk-onboarding-actions">
      {tourSteps.length ? <div className="pk-onboarding-tour-entry"><span className="pk-onboarding-tour-symbol" aria-hidden="true"><CompassIcon /></span><div><h3>{text.tourTitle}</h3><p>{progress.tourCompleted ? text.tourCompleted : canResumeTour && currentTourStep ? text.resumeAt?.(currentTourStep.title) : text.tourDescription}</p></div><Button variant={allComplete && !progress.tourCompleted ? "primary" : "outline"} size="sm" disabled={pending !== null} onClick={() => { if (progress.tourCompleted) update({ tourStepId: tourSteps[0]?.id ?? null, tourCompleted: false }); setTourOpen(true); }}>{progress.tourCompleted ? text.restartTour : canResumeTour ? text.resumeTour : text.startTour}</Button></div> : null}
      <Button variant="ghost" size="sm" disabled={pending !== null} onClick={() => { update(normalize(undefined)); setError(null); }}>{text.restart}</Button>
    </footer>
    <GuidedTour steps={tourSteps} open={tourOpen} stepId={progress.tourStepId} onStepChange={tourStepId => update({ tourStepId })} onDismiss={() => setTourOpen(false)} onFinish={() => { update({ tourCompleted: true }); setTourOpen(false); }} {...(tourLabels ? { labels: tourLabels } : {})} />
  </section>;
}
