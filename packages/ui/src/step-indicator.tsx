"use client";

import { type ComponentPropsWithoutRef, type ReactNode } from "react";
import { classes } from "./classes.js";
import { CheckIcon, CircleAlertIcon } from "./icons.js";
import { formatNumber } from "./formatting-utils.js";
import { useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";

export interface StepIndicatorLabels { label: string; complete: string; current: string; error: string; upcoming: string }
declare module "./localization.js" { interface KitMessageCatalog { stepIndicator: StepIndicatorLabels } }
const defaultLabels: StepIndicatorLabels = { label: "Progress", complete: "Complete", current: "Current step", error: "Needs attention", upcoming: "Upcoming" };

export interface StepIndicatorItem {
  id: string;
  label: ReactNode;
  description?: ReactNode;
  status?: "complete" | "error" | "upcoming";
}
export interface StepIndicatorProps extends Omit<ComponentPropsWithoutRef<"nav">, "children" | "onChange"> {
  steps: readonly StepIndicatorItem[];
  currentStep: string;
  /** Only completed steps become buttons. The host owns validation and navigation. */
  onStepChange?: (id: string) => void;
  disabled?: boolean;
  orientation?: "horizontal" | "vertical";
  labels?: Partial<StepIndicatorLabels>;
}

export function StepIndicator({ steps, currentStep, onStepChange, disabled = false, orientation = "horizontal", labels: overrides,
  className, "aria-label": label, ...props }: StepIndicatorProps) {
  const text = useComponentLabels("stepIndicator", defaultLabels, overrides);
  const { locale } = useLocale();
  const dir = useLocaleDirection();
  return <nav {...props} dir={props.dir ?? dir} className={classes("pk-step-indicator", className)} aria-label={label ?? text.label} data-orientation={orientation}>
    <ol>{steps.map((step, index) => {
      const current = step.id === currentStep;
      const state = step.status === "error" ? "error" : current ? "current" : step.status ?? "upcoming";
      const body = <><span className="pk-step-marker" aria-hidden="true">{state === "complete" ? <CheckIcon size="sm" /> : state === "error" ? <CircleAlertIcon size="sm" /> : formatNumber(index + 1, { locale })}</span><span className="pk-step-copy"><span className="pk-step-label">{step.label}</span><span className="pk-step-state">{text[state]}</span>{step.description ? <span className="pk-step-description">{step.description}</span> : null}</span></>;
      return <li key={step.id} data-state={state} aria-current={current ? "step" : undefined}>
        {onStepChange && state === "complete" && !current ? <button type="button" className="pk-step-content" disabled={disabled} onClick={() => onStepChange(step.id)}>{body}</button> : <span className="pk-step-content">{body}</span>}
      </li>;
    })}</ol>
  </nav>;
}
