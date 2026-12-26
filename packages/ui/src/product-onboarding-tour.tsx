"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "./icons.js";
import { Button } from "./button.js";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./dialog.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, type KitDirection } from "./localization.js";

export interface TourStep {
  id: string;
  title: string;
  description: ReactNode;
  /** A stable selector or resolver. Omit for an introductory step without an anchor. */
  target?: string | (() => HTMLElement | null);
}
export interface GuidedTourLabels {
  previous: string; next: string; finish: string; dismiss: string; skip: string; unavailable: string;
  progress: (step: number, total: number, locale?: string) => string;
  upNext?: (title: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { guidedTour: GuidedTourLabels } }
const defaults: GuidedTourLabels = {
  previous: "Previous step", next: "Next step", finish: "Finish tour", dismiss: "Close tour", skip: "Skip step",
  unavailable: "This part of the page is not available right now. You can continue the tour or return later.",
  progress: (step, total, locale = "en-US") => `Step ${step.toLocaleString(locale)} of ${total.toLocaleString(locale)}`,
  upNext: title => `Next: ${title}`,
};
export interface GuidedTourProps {
  steps: readonly TourStep[];
  open: boolean;
  stepId: string | null;
  onStepChange: (id: string) => void;
  onDismiss: () => void;
  onFinish: () => void;
  labels?: Partial<GuidedTourLabels>;
  dir?: KitDirection;
}
interface TargetRect { left: number; top: number; right: number; bottom: number; width: number; height: number }
function resolveTarget(step: TourStep | undefined): HTMLElement | null {
  try {
    const target = typeof step?.target === "function" ? step.target() : step?.target ? document.querySelector<HTMLElement>(step.target) : null;
    if (!target?.isConnected || target.closest("[hidden], [inert]")) return null;
    const style = getComputedStyle(target);
    if (style.display === "none" || style.visibility === "hidden" || target.getClientRects().length === 0) return null;
    return target;
  } catch { return null; }
}

export function GuidedTour({ steps, open, stepId, onStepChange, onDismiss, onFinish, labels, dir }: GuidedTourProps) {
  const text = useComponentLabels("guidedTour", defaults, labels);
  const { locale } = useLocale();
  const index = Math.max(0, steps.findIndex(step => step.id === stepId));
  const step = steps[index];
  const nextStep = steps[index + 1];
  const stepRef = useRef(step);
  stepRef.current = step;
  const [target, setTarget] = useState<TargetRect | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const restoreFocus = useRef<HTMLElement | null>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  useEffect(() => {
    setTarget(null);
    if (!open || !step) return;
    let frame = 0;
    let lastTarget: HTMLElement | null = null;
    const measure = () => {
      const element = resolveTarget(stepRef.current);
      if (element !== lastTarget) {
        if (lastTarget) resize.unobserve(lastTarget);
        if (element) { resize.observe(element); element.scrollIntoView({ block: "center", inline: "nearest", behavior: "auto" }); }
        lastTarget = element;
      }
      const rect = element?.getBoundingClientRect();
      const next = rect ? { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height } : null;
      setTarget(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["hidden", "class", "style"] });
    const resize = new ResizeObserver(schedule);
    resize.observe(document.documentElement);
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    schedule();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect(); window.removeEventListener("scroll", schedule, true); window.removeEventListener("resize", schedule); window.visualViewport?.removeEventListener("resize", schedule); };
  }, [open, step?.id, step?.target]);

  useLayoutEffect(() => {
    if (!open || !target || !panel.current) { setPosition(null); return; }
    const element = panel.current;
    const measure = () => {
      const bounds = element.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(element).paddingLeft) || 0;
      const width = window.visualViewport?.width ?? window.innerWidth;
      const height = window.visualViewport?.height ?? window.innerHeight;
      const viewportLeft = window.visualViewport?.offsetLeft ?? 0;
      const viewportTop = window.visualViewport?.offsetTop ?? 0;
      const left = Math.max(viewportLeft + gap, Math.min(target.left, viewportLeft + width - bounds.width - gap));
      const below = target.bottom + gap;
      const proposed = below + bounds.height <= viewportTop + height - gap ? below : target.top - bounds.height - gap;
      const top = Math.max(viewportTop + gap, Math.min(proposed, viewportTop + height - bounds.height - gap));
      setPosition(previous => previous?.left === left && previous.top === top ? previous : { left, top });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [open, target]);
  useEffect(() => { if (open) title.current?.focus(); }, [open, step?.id]);

  if (!step) return null;
  return <LocaleDirectionProvider dir={dir}>
    {open && target ? createPortal(<div className="pk-tour-target" aria-hidden="true" style={{ left: Math.max(0, target.left), top: Math.max(0, target.top), width: Math.max(0, Math.min(target.right, window.innerWidth) - Math.max(0, target.left)), height: Math.max(0, Math.min(target.bottom, window.innerHeight) - Math.max(0, target.top)) }} />, document.body) : null}
    <Dialog open={open} onOpenChange={next => { if (!next) onDismiss(); }}><DialogContent ref={panel} size="sm" className="pk-guided-tour" closeLabel={text.dismiss}
      style={position ? { left: position.left, top: position.top, transform: "none" } : undefined}
      onOpenAutoFocus={event => { event.preventDefault(); restoreFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; title.current?.focus(); }}
      onCloseAutoFocus={event => { event.preventDefault(); if (restoreFocus.current?.isConnected) restoreFocus.current.focus(); }}>
      <DialogHeader><p className="pk-tour-progress">{text.progress(index + 1, steps.length, locale)}</p><ol className="pk-tour-step-track" aria-hidden="true">{steps.map((item, itemIndex) => <li key={item.id} data-state={itemIndex < index ? "complete" : itemIndex === index ? "current" : "upcoming"} />)}</ol><DialogTitle ref={title} tabIndex={-1}>{step.title}</DialogTitle><DialogDescription asChild><div>{step.description}</div></DialogDescription></DialogHeader>
      {step.target && !target ? <p className="pk-tour-unavailable" role="status">{text.unavailable}</p> : null}
      {nextStep ? <p className="pk-tour-next-preview">{text.upNext?.(nextStep.title)}</p> : null}
      <DialogFooter><Button variant="ghost" size="sm" startIcon={<ArrowLeftIcon className="pk-tour-direction" />} disabled={index === 0} onClick={() => { const previous = steps[index - 1]; if (previous) onStepChange(previous.id); }}>{text.previous}</Button>
        <Button size="sm" endIcon={index === steps.length - 1 ? <CheckIcon /> : <ArrowRightIcon className="pk-tour-direction" />} onClick={() => { const next = steps[index + 1]; if (next) onStepChange(next.id); else onFinish(); }}>{index === steps.length - 1 ? text.finish : step.target && !target ? text.skip : text.next}</Button>
      </DialogFooter>
    </DialogContent></Dialog>
  </LocaleDirectionProvider>;
}
