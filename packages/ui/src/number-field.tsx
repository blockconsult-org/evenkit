"use client";

import { forwardRef, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "./button.js";
import { TextField, type TextFieldProps } from "./field.js";
import { useValueFieldReset } from "./multi-value-reset.js";
import { PlusIcon } from "./icons.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js";
import { assertNumberConstraints, parseLocaleNumberDetailed, stepNumber, numberValidationIssue, numberIssueMessage, type NumberConstraints, type NumberIssue } from "./number-field-utils.js";

export { parseLocaleNumber, parseLocaleNumberDetailed, stepNumber, validateNumber, numberValidationIssue, numberIssueMessage, type ParsedNumber, type ParsedNumberDetailed, type NumberConstraints, type NumberIssue } from "./number-field-utils.js";

export interface NumberFieldLabels {
  increase: string; decrease: string; incomplete: string; required: string;
  invalidIssue: (issue: NumberIssue, locale: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { numberField: NumberFieldLabels } }
const defaultNumberFieldLabels: NumberFieldLabels = { increase: "Increase value", decrease: "Decrease value", incomplete: "Finish entering the number.", required: "Enter a value.", invalidIssue: numberIssueMessage };

export interface NumberFieldProps extends Omit<TextFieldProps, "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step" | "name" | "endAdornment">, NumberConstraints {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  locale?: string;
  name?: string;
  useGrouping?: boolean;
  minimumFractionDigits?: number;
  showSteppers?: boolean;
  unit?: ReactNode;
  increaseLabel?: string;
  decreaseLabel?: string;
  labels?: Partial<NumberFieldLabels>;
}

export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(function NumberField({
  value, defaultValue = null, onValueChange, locale: suppliedLocale, min, max, step, maximumFractionDigits = 6, minimumFractionDigits = 0,
  name, form, disabled, readOnly, useGrouping = true, showSteppers = true, unit, increaseLabel: suppliedIncreaseLabel, decreaseLabel: suppliedDecreaseLabel, labels: overrides,
  onBlur, onFocus, onKeyDown, onInvalid, error, ...props
}, ref) {
  const scope = useLocale();
  const locale = suppliedLocale ?? scope.locale;
  const inheritedDir = useLocaleDirection();
  const dir = props.dir ?? inheritedDir;
  const unitId = useId();
  const hasSteppers = showSteppers && !readOnly;
  const labels = useComponentLabels("numberField", defaultNumberFieldLabels, overrides);
  const increaseLabel = suppliedIncreaseLabel ?? labels.increase;
  const decreaseLabel = suppliedDecreaseLabel ?? labels.decrease;
  const constraints = { ...(min !== undefined ? { min } : {}), ...(max !== undefined ? { max } : {}), ...(step !== undefined ? { step } : {}), maximumFractionDigits };
  assertNumberConstraints(constraints);
  if (minimumFractionDigits > maximumFractionDigits) throw new RangeError("minimumFractionDigits must not exceed maximumFractionDigits.");
  const format = (number: number | null) => number === null ? "" : new Intl.NumberFormat(locale, { maximumFractionDigits: 20, minimumFractionDigits, useGrouping }).format(number);
  const [local, setLocal] = useState(defaultValue);
  const current = value !== undefined ? value : local;
  const [draft, setDraft] = useState(() => format(current));
  const [draftLocale, setDraftLocale] = useState(locale);
  const [issue, setIssue] = useState<"validation" | NumberIssue | { native: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const lastPublished = useRef(current);
  const previousFormat = useRef({ locale, maximumFractionDigits, minimumFractionDigits, useGrouping, readOnly });
  function publish(next: number | null) {
    lastPublished.current = next;
    if (value === undefined) setLocal(next);
    onValueChange?.(next);
  }
  useEffect(() => {
    const before = previousFormat.current;
    const draftStatus = parseLocaleNumberDetailed(draft, draftLocale, constraints).status;
    const canReformat = draftStatus !== "invalid" && draftStatus !== "incomplete";
    if (!Object.is(current, lastPublished.current) || (before.locale !== locale && canReformat) || before.maximumFractionDigits !== maximumFractionDigits || before.minimumFractionDigits !== minimumFractionDigits || before.useGrouping !== useGrouping || (readOnly && !before.readOnly)) {
      setDraft(format(current)); setDraftLocale(locale); setIssue(null); lastPublished.current = current;
    }
    previousFormat.current = { locale, maximumFractionDigits, minimumFractionDigits, useGrouping, readOnly };
  });
  useValueFieldReset(input, form, () => {
    const next = value === undefined ? defaultValue : value;
    if (value === undefined) setLocal(next);
    setDraft(format(next)); setDraftLocale(locale); setIssue(null); lastPublished.current = next;
  });
  const parsed = parseLocaleNumberDetailed(draft, draftLocale, constraints);
  const validation = parsed.status === "invalid" ? labels.invalidIssue(parsed.issue, locale) || numberIssueMessage(parsed.issue) : parsed.status === "incomplete" ? labels.incomplete || defaultNumberFieldLabels.incomplete : parsed.status === "empty" && props.required ? labels.required || defaultNumberFieldLabels.required : "";
  const shownIssue = issue === "validation" ? validation : issue ? "native" in issue ? issue.native : labels.invalidIssue(issue, locale) || numberIssueMessage(issue) : "";
  useEffect(() => { input.current?.setCustomValidity(disabled || readOnly ? "" : validation); }, [validation, disabled, readOnly]);
  function commit() {
    if (parsed.status === "invalid" || parsed.status === "incomplete") { setIssue("validation"); return; }
    // Required feedback starts at native validation; preserve it on later blur.
    if (parsed.status === "empty" && props.required) return;
    const next = parsed.status === "empty" ? null : parsed.value;
    if (!Object.is(next, current)) publish(next);
    setDraft(format(next)); setDraftLocale(locale); setIssue(null);
  }
  function increment(direction: -1 | 1) {
    const numericDraft = parseLocaleNumberDetailed(draft, draftLocale, { maximumFractionDigits: 15 });
    const next = stepNumber(numericDraft.status === "valid" ? numericDraft.value : current, direction, constraints);
    const problem = numberValidationIssue(next, constraints);
    if (problem) { setIssue(problem); return; }
    publish(next); setDraft(format(next)); setDraftLocale(locale); setIssue(null); input.current?.focus();
  }
  return <LocaleDirectionProvider dir={dir}><div className="pk-number-field" dir={dir}>
    <TextField {...props} dir={dir} ref={node => {
      input.current = node;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    }} type="text" inputMode="decimal" role="spinbutton" form={form} disabled={disabled} readOnly={readOnly} value={draft}
      aria-describedby={[props["aria-describedby"], unit ? unitId : undefined].filter(Boolean).join(" ") || undefined}
      aria-valuenow={parsed.status === "valid" ? parsed.value : undefined} aria-valuemin={min} aria-valuemax={max} aria-valuetext={draft || undefined}
      onInvalid={event => { onInvalid?.(event); if (!event.defaultPrevented) setIssue(validation ? "validation" : { native: event.currentTarget.validationMessage }); }}
      error={error || shownIssue} onChange={event => {
        const text = event.currentTarget.value;
        setDraft(text); setIssue(null);
        if (!text) setDraftLocale(locale);
        const next = parseLocaleNumberDetailed(text, text ? draftLocale : locale, constraints);
        if (next.status === "empty") publish(null);
        else if (next.status === "valid") publish(next.value);
      }} onBlur={event => { onBlur?.(event); if (!event.defaultPrevented) commit(); }} onFocus={onFocus}
      onKeyDown={event => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.nativeEvent.isComposing || disabled || readOnly) return;
        if (event.key === "ArrowUp" || event.key === "ArrowDown") { event.preventDefault(); increment(event.key === "ArrowUp" ? 1 : -1); }
        else if (event.key === "Enter") commit();
      }}
      endAdornment={unit || hasSteppers ? <>{unit ? <span className="pk-number-unit" id={unitId}>{unit}</span> : null}{hasSteppers ? <TooltipProvider><span className="pk-number-steppers">
        <Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="xs" shape="icon" aria-label={decreaseLabel} disabled={disabled || (parsed.status === "valid" && min !== undefined && parsed.value <= min)} onMouseDown={event => event.preventDefault()} onClick={() => increment(-1)}><span className="pk-number-minus" aria-hidden="true">−</span></Button></TooltipTrigger><TooltipContent>{decreaseLabel}</TooltipContent></Tooltip>
        <Tooltip><TooltipTrigger asChild><Button type="button" variant="ghost" size="xs" shape="icon" aria-label={increaseLabel} disabled={disabled || (parsed.status === "valid" && max !== undefined && parsed.value >= max)} onMouseDown={event => event.preventDefault()} onClick={() => increment(1)}><PlusIcon size="sm" /></Button></TooltipTrigger><TooltipContent>{increaseLabel}</TooltipContent></Tooltip>
      </span></TooltipProvider> : null}</> : undefined} />
    {name ? <input type="hidden" name={name} form={form} value={readOnly ? current ?? "" : parsed.status === "valid" ? parsed.value : ""} disabled={disabled} /> : null}
  </div></LocaleDirectionProvider>;
});

export interface CurrencyFieldProps extends Omit<NumberFieldProps, "unit"> { currency: string }
/** Values use major currency units. Applications own conversion to minor-unit integers. */
export const CurrencyField = forwardRef<HTMLInputElement, CurrencyFieldProps>(function CurrencyField({ currency, locale: suppliedLocale, maximumFractionDigits, minimumFractionDigits, ...props }, ref) {
  const scope = useLocale();
  const locale = suppliedLocale ?? scope.locale;
  const digits = new Intl.NumberFormat(locale, { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  return <NumberField {...props} ref={ref} locale={locale} maximumFractionDigits={maximumFractionDigits ?? digits} minimumFractionDigits={minimumFractionDigits ?? digits} unit={currency.toUpperCase()} />;
});

/** Percentage values use percentage points: 12.5 means 12.5%, not 1250%. */
export const PercentageField = forwardRef<HTMLInputElement, Omit<NumberFieldProps, "unit">>(function PercentageField(props, ref) {
  return <NumberField {...props} ref={ref} unit="%" />;
});
export interface UnitFieldProps extends Omit<NumberFieldProps, "unit"> { unit: string }
export const UnitField = forwardRef<HTMLInputElement, UnitFieldProps>(function UnitField(props, ref) {
  return <NumberField {...props} ref={ref} />;
});
