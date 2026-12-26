"use client";

import { Slider } from "@base-ui/react/slider";
import { useId, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { classes } from "./classes.js";
import { TextField } from "./field.js";
import { useInheritedDirection } from "./use-inherited-direction.js";
import { useValueFieldReset } from "./multi-value-reset.js";
import { assertNumberConstraints, numberIssueMessage, parseLocaleNumberDetailed, validateNumber, type NumberIssue } from "./number-field-utils.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";

export interface SliderFieldLabels {
  value: string;
  lower: string;
  upper: string;
  /** Receives the parser's diagnostic; replace it to translate validation text. */
  invalid: (message: string) => string;
  /** Structured diagnostics for translation. Explicit legacy invalid overrides still win over provider messages. */
  invalidIssue?: (issue: NumberIssue, locale: string) => string;
  incomplete: string;
  empty: string;
}
declare module "./localization.js" { interface KitMessageCatalog { sliderField: SliderFieldLabels } }

const defaultLabels: SliderFieldLabels = {
  value: "Value", lower: "Minimum", upper: "Maximum", invalid: message => message,
  incomplete: "Finish entering the number.", empty: "Enter a value.",
};

interface SliderFieldBaseProps extends Omit<ComponentPropsWithoutRef<"div">, "children" | "defaultValue" | "onChange" | "dir"> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  disabled?: boolean;
  readOnly?: boolean;
  form?: string;
  locale?: string;
  dir?: "ltr" | "rtl";
  labels?: Partial<SliderFieldLabels>;
  formatValue?: (value: number) => string;
}

export interface SliderFieldProps extends SliderFieldBaseProps {
  value?: number;
  defaultValue?: number;
  name?: string;
  onValueChange?: (value: number) => void;
  onValueCommitted?: (value: number) => void;
}

export interface RangeSliderFieldProps extends SliderFieldBaseProps {
  value?: readonly [number, number];
  defaultValue?: readonly [number, number];
  /** Distinct names submit each bound once; omit names for an unnamed control. */
  names?: readonly [string, string];
  minStepsBetweenValues?: number;
  onValueChange?: (value: readonly [number, number]) => void;
  onValueCommitted?: (value: readonly [number, number]) => void;
}

interface NumericValueProps {
  id: string; label: string; value: number; min: number; max: number; origin: number; step: number;
  name: string | undefined; form: string | undefined; disabled: boolean; readOnly: boolean;
  locale: string; resetRevision: number; labels: SliderFieldLabels; description: string | undefined;
  issueMessage: (issue: NumberIssue) => string;
  onChange: (value: number) => void; onCommit: (value: number) => void;
}

function NumericValue({ id, label, value, min, max, origin, step, name, form, disabled, readOnly, locale, resetRevision, labels, description, issueMessage, onChange, onCommit }: NumericValueProps) {
  const format = (number: number) => new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 15 }).format(number);
  const [draft, setDraft] = useState(() => format(value));
  const [showError, setShowError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const published = useRef(value);
  const previous = useRef({ locale, resetRevision, readOnly });
  useLayoutEffect(() => {
    if (value !== published.current || locale !== previous.current.locale || resetRevision !== previous.current.resetRevision || (readOnly && !previous.current.readOnly)) {
      setDraft(format(value)); setShowError(false); published.current = value;
    }
    previous.current = { locale, resetRevision, readOnly };
  });
  const parsed = parseLocaleNumberDetailed(draft, locale, { min: origin, step, maximumFractionDigits: 15 });
  const issue = parsed.status === "empty" ? labels.empty.trim() ? labels.empty : defaultLabels.empty : parsed.status === "incomplete" ? labels.incomplete.trim() ? labels.incomplete : defaultLabels.incomplete
    : parsed.status === "invalid" ? issueMessage(parsed.issue)
    : parsed.value < min ? issueMessage({ code: "min", min })
    : parsed.value > max ? issueMessage({ code: "max", max }) : "";
  useLayoutEffect(() => { input.current?.setCustomValidity(issue); }, [issue]);
  function commit() {
    setShowError(Boolean(issue));
    if (!issue && parsed.status === "valid") { setDraft(format(parsed.value)); onCommit(parsed.value); }
  }
  return <div className="pk-slider-number">
    <TextField ref={input} id={id} label={label} type="text" inputMode="decimal" form={form}
      value={draft} disabled={disabled} readOnly={readOnly} aria-describedby={description}
      error={showError ? issue : undefined} onInvalid={() => setShowError(true)}
      onChange={event => {
        const text = event.currentTarget.value;
        setDraft(text); setShowError(false);
        const next = parseLocaleNumberDetailed(text, locale, { min: origin, step, maximumFractionDigits: 15 });
        if (next.status === "valid" && next.value >= min && next.value <= max) {
          published.current = next.value; onChange(next.value);
        }
      }} onBlur={commit} onKeyDown={event => {
        if (event.nativeEvent.isComposing || disabled || readOnly) return;
        if (event.key === "Enter") commit();
        if (event.key === "Escape") { event.preventDefault(); setDraft(format(value)); setShowError(false); }
      }} />
    {name ? <input type="hidden" name={name} form={form} disabled={disabled} value={readOnly ? value : !issue && parsed.status === "valid" ? parsed.value : ""} /> : null}
  </div>;
}

interface SliderFieldControlProps extends SliderFieldBaseProps {
  values: readonly number[];
  names: readonly (string | undefined)[];
  resetValues: () => void;
  onChange: (values: readonly number[]) => void;
  onCommit: (values: readonly number[]) => void;
  minStepsBetweenValues?: number;
}

// The primitive uses floating-point distance checks. Integer indexes preserve decimal gaps.
function sliderScale(min: number, max: number, step: number) {
  const units = (value: number) => {
    const [coefficient = "0", exponent = "0"] = String(value).toLowerCase().split("e");
    const fractionDigits = coefficient.split(".")[1]?.length ?? 0;
    return BigInt(coefficient.replace(".", "")) * 10n ** BigInt(15 + Number(exponent) - fractionDigits);
  };
  const origin = units(min);
  const increment = units(step);
  const count = Number((units(max) - origin) / increment);
  if (!Number.isSafeInteger(count)) throw new RangeError("The slider must have a safe integer number of steps.");
  return {
    count,
    index: (value: number) => Number((units(value) - origin) / increment),
    steps: (value: number) => Number(units(value) / increment),
    value: (index: number) => {
      const scaled = origin + BigInt(Math.round(index)) * increment;
      const digits = (scaled < 0n ? -scaled : scaled).toString().padStart(16, "0");
      return Number(`${scaled < 0n ? "-" : ""}${digits.slice(0, -15)}.${digits.slice(-15)}`);
    },
  };
}

function SliderFieldControl({ label, hint, error, values, names, resetValues, onChange, onCommit,
  min = 0, max = 100, step = 1, largeStep: suppliedLargeStep, minStepsBetweenValues = 0,
  disabled = false, readOnly = false, form, locale: suppliedLocale, dir: suppliedDirection, labels: overrides,
  formatValue, className, id, "aria-describedby": describedBy, ...props }: SliderFieldControlProps) {
  const scope = useLocale();
  const locale = suppliedLocale ?? scope.locale;
  const scopeDirection = useLocaleDirection();
  const dir = suppliedDirection ?? scopeDirection;
  assertNumberConstraints({ min, max, step, maximumFractionDigits: 15 });
  if (min === max || validateNumber(max, { min, step, maximumFractionDigits: 15 })) throw new RangeError("Slider bounds must span a positive whole number of steps.");
  const scale = sliderScale(min, max, step);
  if (!Number.isSafeInteger(minStepsBetweenValues) || minStepsBetweenValues < 0 || minStepsBetweenValues > scale.count) throw new RangeError("The minimum range distance must fit the slider bounds.");
  if (suppliedLargeStep !== undefined && (suppliedLargeStep <= 0 || validateNumber(suppliedLargeStep, { min: 0, step, maximumFractionDigits: 15 }))) throw new RangeError("largeStep must be a positive multiple of step.");
  for (const value of values) {
    const problem = validateNumber(value, { min, max, step, maximumFractionDigits: 15 });
    if (problem) throw new RangeError(`Invalid slider value: ${problem}`);
  }
  const indexes = values.map(scale.index);
  if (values.length === 2 && indexes[1]! - indexes[0]! < minStepsBetweenValues) throw new RangeError("Slider values must be ordered and meet the minimum distance.");
  const lowerBound = (index: number) => index === 1 ? scale.value(indexes[0]! + minStepsBetweenValues) : min;
  const upperBound = (index: number) => values.length === 2 && index === 0 ? scale.value(indexes[1]! - minStepsBetweenValues) : max;
  const generatedId = useId();
  const controlId = id ?? `pk-slider-${generatedId}`;
  const labelId = `${controlId}-label`;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const description = [describedBy, hint ? hintId : undefined, error ? errorId : undefined].filter(Boolean).join(" ") || undefined;
  const labels = useComponentLabels("sliderField", defaultLabels, overrides);
  const issueMessage = (issue: NumberIssue) => {
    const fallback = numberIssueMessage(issue);
    const message = overrides?.invalidIssue?.(issue, locale)
      ?? (overrides?.invalid ? overrides.invalid(fallback) : labels.invalidIssue?.(issue, locale) ?? labels.invalid(fallback));
    return message.trim() ? message : fallback;
  };
  const root = useRef<HTMLDivElement>(null);
  const controlDirection = useInheritedDirection(root, dir);
  const firstInput = useRef<HTMLInputElement>(null);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const [resetRevision, setResetRevision] = useState(0);
  const isRange = values.length === 2;
  const formatter = (number: number) => formatValue?.(number) ?? new Intl.NumberFormat(locale, { maximumFractionDigits: 15 }).format(number);
  useValueFieldReset(firstInput, form, () => { resetValues(); setResetRevision(revision => revision + 1); });
  useLayoutEffect(() => {
    inputs.current.forEach((input, index) => {
      if (!input) return;
      input.setAttribute("aria-readonly", String(readOnly));
      input.setAttribute("aria-invalid", String(Boolean(error)));
      input.setAttribute("aria-valuenow", String(values[index]));
      input.setAttribute("aria-valuemin", String(lowerBound(index)));
      input.setAttribute("aria-valuemax", String(upperBound(index)));
      // A controlled host may retain its value during native reset.
      if (input.value !== String(indexes[index])) input.value = String(indexes[index]);
    });
  });
  const blocked = () => disabled || readOnly || Boolean(firstInput.current?.matches(":disabled"));
  function change(next: readonly number[]) {
    if (blocked()) return;
    if (next.some((number, index) => number !== values[index])) onChange(next);
  }
  return <LocaleDirectionProvider dir={controlDirection}>
    <div {...props} ref={root} id={controlId} dir={dir} className={classes("pk-slider-field", className)}
      role={props.role ?? "group"} aria-labelledby={props["aria-labelledby"] ?? (props["aria-label"] ? undefined : labelId)}
      data-disabled={disabled || undefined} data-readonly={readOnly || undefined} data-invalid={Boolean(error) || undefined}>
      <div className="pk-slider-heading"><span id={labelId} className="pk-label">{label}</span>
        <bdi className="pk-slider-value" aria-hidden="true" dir="ltr">{values.map(formatter).join(" – ")}</bdi></div>
      {hint ? <div className="pk-field-hint" id={hintId}>{typeof hint === "string" ? <bdi>{hint}</bdi> : hint}</div> : null}
      <Slider.Root className="pk-slider-root" value={indexes} min={0} max={scale.count} step={1} largeStep={suppliedLargeStep === undefined ? 10 : scale.steps(suppliedLargeStep)}
        minStepsBetweenValues={minStepsBetweenValues} thumbCollisionBehavior="none" thumbAlignment="edge"
        disabled={disabled} form={form} locale={locale} aria-labelledby={labelId}
        onValueChange={(next, details) => { if (blocked()) { details.cancel(); return; } change(next.map(scale.value)); }}
        onValueCommitted={next => { if (!blocked()) onCommit(next.map(scale.value)); }}>
        <Slider.Control className="pk-slider-control" onPointerDownCapture={event => { if (blocked()) { event.preventDefault(); event.stopPropagation(); } }}>
          <Slider.Track className="pk-slider-track"><Slider.Indicator className="pk-slider-indicator" /></Slider.Track>
          {values.map((_, index) => <Slider.Thumb className="pk-slider-thumb" key={index} index={index}
            aria-labelledby={isRange ? `${labelId} ${controlId}-bound-${index}` : labelId} aria-describedby={description}
            getAriaValueText={(_, indexValue) => formatter(scale.value(indexValue))}
            inputRef={node => { inputs.current[index] = node; if (index === 0) firstInput.current = node; }}
            onKeyDown={event => { if (blocked()) event.preventDefault(); }} />)}
        </Slider.Control>
      </Slider.Root>
      <div className="pk-slider-inputs" data-range={isRange || undefined}>
        {values.map((value, index) => <div key={index}>
          {isRange ? <span className="pk-visually-hidden" id={`${controlId}-bound-${index}`}>{index === 0 ? labels.lower : labels.upper}</span> : null}
          <NumericValue id={`${controlId}-number-${index}`} label={isRange ? index === 0 ? labels.lower : labels.upper : labels.value}
            value={value} min={lowerBound(index)} max={upperBound(index)} origin={min} step={step}
            name={names[index]} form={form} disabled={disabled} readOnly={readOnly} locale={locale} resetRevision={resetRevision}
            labels={labels} description={description} issueMessage={issueMessage}
            onChange={next => change(values.map((number, bound) => bound === index ? next : number))}
            onCommit={next => { if (!blocked()) onCommit(values.map((number, bound) => bound === index ? next : number)); }} />
        </div>)}
      </div>
      {error ? <div className="pk-field-error" id={errorId} role="alert">{error}</div> : null}
    </div>
  </LocaleDirectionProvider>;
}

/** A slider always has a number; its visible numeric alternative validates incomplete drafts. */
export function SliderField({ value, defaultValue, onValueChange, onValueCommitted, name, ...props }: SliderFieldProps) {
  const [local, setLocal] = useState(defaultValue ?? props.min ?? 0);
  const current = value ?? local;
  return <SliderFieldControl {...props} values={[current]} names={[name]}
    resetValues={() => { if (value === undefined) setLocal(defaultValue ?? props.min ?? 0); }}
    onChange={next => { if (value === undefined) setLocal(next[0]!); onValueChange?.(next[0]!); }}
    onCommit={next => onValueCommitted?.(next[0]!)} />;
}

/** Lower and upper handles retain their identity and never cross. */
export function RangeSliderField({ value, defaultValue, onValueChange, onValueCommitted, names, ...props }: RangeSliderFieldProps) {
  const [local, setLocal] = useState<readonly [number, number]>(defaultValue ?? [props.min ?? 0, props.max ?? 100]);
  return <SliderFieldControl {...props} values={value ?? local} names={names ?? []}
    resetValues={() => { if (value === undefined) setLocal(defaultValue ?? [props.min ?? 0, props.max ?? 100]); }}
    onChange={next => { const range = [next[0]!, next[1]!] as const; if (value === undefined) setLocal(range); onValueChange?.(range); }}
    onCommit={next => onValueCommitted?.([next[0]!, next[1]!])} />;
}
