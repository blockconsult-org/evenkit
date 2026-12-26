"use client";

import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type ReactNode, type RefObject } from "react";
import { Button } from "./button.js";
import { Input } from "./field.js";
import { FieldFrame, useFieldDescription, type FieldContentProps } from "./field-frame.js";
import { CalendarDaysIcon } from "./icons.js";
import { Calendar, type CalendarProps } from "./date-calendar.js";
import { dateRangeValidationIssue, dateValidationIssue, dateIssueMessage, displayLocalTime, parseDateOnly, parseLocalTime, timeValidationIssue, timeIssueMessage, type DateConstraints, type DateOnly, type DateRange, type LocalTime, type DateIssue, type TimeIssue } from "./date-utils.js";
import { formatDateOnly } from "./formatting-utils.js";
import { LocaleDirectionProvider, defaultCommonLabels, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";
import { Popover, PopoverContent, PopoverTrigger } from "./overlays.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js";

export interface DateControlsLabels {
  required: string; dateFormatHint: string; calendar: string; rangeCalendar: string; start: string; end: string; rangePrompt: string;
  dateIssue: (issue: DateIssue, locale: string) => string;
  timeIssue: (issue: TimeIssue, locale: string) => string;
  timeFormatHint: (hourCycle: 12 | 24) => string;
  invalidTime: (hourCycle: 12 | 24) => string;
  calendarTrigger: (label: string, value: DateOnly | null, locale: string) => string;
  rangeEndPrompt: (start: DateOnly, locale: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { dateControls: DateControlsLabels } }
const defaultDateControlsLabels: DateControlsLabels = {
  required: "Enter a value.", dateFormatHint: "YYYY-MM-DD.", calendar: "Choose date", rangeCalendar: "Choose date range", start: "Start date", end: "End date", rangePrompt: "Choose the first and last day.",
  dateIssue: dateIssueMessage, timeIssue: timeIssueMessage,
  timeFormatHint: hourCycle => hourCycle === 24 ? "24-hour time, HH:mm." : "12-hour time, h:mm AM or PM.",
  invalidTime: hourCycle => hourCycle === 24 ? "Enter a time such as 09:30." : "Enter a time such as 9:30 AM.",
  calendarTrigger: (label, value, locale) => value ? `${label}, ${formatDateOnly(value, { locale })}` : label,
  rangeEndPrompt: (start, locale) => `${formatDateOnly(start, { locale })} selected. Choose an end date.`,
};

interface ValueProps {
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null) => void) | undefined;
}
interface TextValueProps extends Omit<ComponentPropsWithoutRef<"input">, "value" | "defaultValue" | "onChange" | "type" | "min" | "max" | "size">, FieldContentProps, ValueProps {
  endAdornment?: ReactNode;
}
interface CanonicalFieldProps extends TextValueProps {
  parse: (text: string) => string | null;
  display: (value: string | null) => string;
  validate: (value: string) => string | null;
  formatHint: string;
  invalidMessage: string;
  requiredMessage: string;
}

function useFormReset(control: { current: HTMLInputElement | HTMLButtonElement | null }, form: string | undefined, reset: () => void) {
  const latestReset = useRef(reset);
  useLayoutEffect(() => { latestReset.current = reset; });
  useEffect(() => {
    const owner = control.current?.form;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const handle = (event: Event) => {
      // A timer runs after every native/React reset listener has had a chance to cancel.
      const timer = setTimeout(() => { timers.delete(timer); if (!event.defaultPrevented) latestReset.current(); });
      timers.add(timer);
    };
    owner?.addEventListener("reset", handle);
    return () => { owner?.removeEventListener("reset", handle); timers.forEach(clearTimeout); };
  }, [control, form]);
}

function useDatePopupAvailability(control: RefObject<HTMLInputElement | HTMLButtonElement | null>, open: boolean, setOpen: (open: boolean) => void, disabled: boolean | undefined, readOnly: boolean | undefined) {
  useEffect(() => {
    if (disabled || readOnly) { setOpen(false); return; }
    if (!open) return;
    const closeIfDisabled = () => { if (control.current?.matches(":disabled")) setOpen(false); };
    closeIfDisabled();
    const observer = new MutationObserver(closeIfDisabled);
    let ancestor = control.current?.parentElement;
    while (ancestor) {
      if (ancestor instanceof HTMLFieldSetElement) observer.observe(ancestor, { attributes: true, attributeFilter: ["disabled"] });
      ancestor = ancestor.parentElement;
    }
    return () => observer.disconnect();
  }, [control, open, setOpen, disabled, readOnly]);
}

const CanonicalField = forwardRef<HTMLInputElement, CanonicalFieldProps>(function CanonicalField({ value, defaultValue = null, onValueChange, parse, display, validate, formatHint, invalidMessage, requiredMessage, label, hint, error, optional, fieldClassName, id, name, form, disabled, readOnly, required, onBlur, onInvalid, endAdornment, "aria-describedby": describedBy, ...props }, forwardedRef) {
  const inheritedDir = useLocaleDirection();
  const dir = props.dir ?? inheritedDir;
  const [local, setLocal] = useState(defaultValue);
  const current = value !== undefined ? value : local;
  const formatted = display(current);
  const [draft, setDraft] = useState({ source: current, format: formatted, text: formatted });
  const [touched, setTouched] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  if (draft.source !== current || draft.format !== formatted) setDraft({ source: current, format: formatted, text: formatted });
  const parsed = draft.text.trim() ? parse(draft.text) : null;
  const validation = !draft.text.trim() ? required ? requiredMessage : null : parsed ? validate(parsed) : invalidMessage;
  const visibleError = error || (touched ? validation : null);
  const fieldHint = typeof hint === "string" ? <bdi>{formatHint} {hint}</bdi> : <><bdi>{formatHint}</bdi>{hint ? <> {hint}</> : null}</>;
  const description = useFieldDescription({ id, hint: fieldHint, error: visibleError, describedBy });
  useLayoutEffect(() => { input.current?.setCustomValidity(disabled || readOnly ? "" : typeof error === "string" ? error : validation ?? ""); }, [validation, error, disabled, readOnly]);
  useFormReset(input, form, () => {
    if (value === undefined) { setLocal(defaultValue); setDraft({ source: defaultValue, format: display(defaultValue), text: display(defaultValue) }); }
    else setDraft({ source: value, format: display(value), text: display(value) });
    setTouched(false);
  });
  return <FieldFrame dir={dir} label={label} hint={fieldHint} error={visibleError} optional={optional ?? false} fieldClassName={fieldClassName} description={description} required={required}>
    <Input {...props} dir={dir} ref={node => { input.current = node; if (typeof forwardedRef === "function") forwardedRef(node); else if (forwardedRef) forwardedRef.current = node; }} id={description.controlId} form={form} disabled={disabled} readOnly={readOnly} required={required} type="text" value={draft.text} aria-describedby={description.descriptionIds} aria-invalid={description.hasError || undefined} endAdornment={endAdornment} onInvalid={event => { setTouched(true); onInvalid?.(event); }} onBlur={event => { setTouched(true); onBlur?.(event); }} onChange={event => {
      const text = event.currentTarget.value;
      const next = parse(text);
      const valid = next && !validate(next) ? next : null;
      if (value === undefined) setLocal(valid);
      setDraft({ source: valid, format: display(valid), text });
      onValueChange?.(valid);
    }} />
    {name ? <input type="hidden" name={name} form={form} disabled={disabled} value={parsed && !validation ? parsed : ""} /> : null}
  </FieldFrame>;
});
const displayDate = (value: string | null) => value ?? "";

export interface DateFieldProps extends TextValueProps, DateConstraints { locale?: string | undefined; labels?: Partial<DateControlsLabels> | undefined }
export const DateField = forwardRef<HTMLInputElement, DateFieldProps>(function DateField({ min, max, isDateUnavailable, locale: suppliedLocale, labels: overrides, ...props }, ref) {
  const scope = useLocale();
  const locale = suppliedLocale ?? scope.locale;
  const labels = useComponentLabels("dateControls", defaultDateControlsLabels, overrides);
  return <CanonicalField {...props} ref={ref} parse={parseDateOnly} display={displayDate} validate={value => { const issue = dateValidationIssue(value, { min, max, isDateUnavailable }); return issue ? labels.dateIssue(issue, locale) || dateIssueMessage(issue) : null; }} formatHint={labels.dateFormatHint} invalidMessage={labels.dateIssue({ code: "invalid" }, locale) || dateIssueMessage({ code: "invalid" })} requiredMessage={labels.required || defaultDateControlsLabels.required} placeholder={props.placeholder ?? "YYYY-MM-DD"} />;
});

export interface DatePickerProps extends DateFieldProps {
  locale?: string | undefined;
  today?: DateOnly | undefined;
  weekStartsOn?: CalendarProps["weekStartsOn"];
  container?: HTMLElement | null | undefined;
  calendarLabel?: string | undefined;
}
export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(function DatePicker({ value, defaultValue = null, onValueChange, locale: suppliedLocale, today, weekStartsOn, container, calendarLabel: suppliedCalendarLabel, labels: overrides, ...props }, ref) {
  const scope = useLocale();
  const inheritedDir = useLocaleDirection();
  const locale = suppliedLocale ?? scope.locale;
  const dir = props.dir ?? inheritedDir;
  const labels = useComponentLabels("dateControls", defaultDateControlsLabels, overrides);
  const calendarLabel = suppliedCalendarLabel ?? labels.calendar;
  const [local, setLocal] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const current = value !== undefined ? value : local;
  const change = (next: string | null) => { if (value === undefined) setLocal(next); onValueChange?.(next); };
  useFormReset(trigger, props.form, () => { if (value === undefined) setLocal(defaultValue); setOpen(false); });
  useDatePopupAvailability(trigger, open, setOpen, props.disabled, props.readOnly);
  return <LocaleDirectionProvider dir={dir}><Popover open={open && !props.disabled && !props.readOnly} onOpenChange={next => setOpen(next && !trigger.current?.matches(":disabled"))}>
    <DateField {...props} dir={dir} locale={locale} labels={labels} ref={ref} value={current} onValueChange={change} endAdornment={<TooltipProvider><Tooltip><TooltipTrigger asChild><PopoverTrigger asChild><Button ref={trigger} form={props.form} className="pk-date-trigger" variant="ghost" size="sm" shape="icon" aria-label={labels.calendarTrigger(calendarLabel, current, locale)} disabled={props.disabled || props.readOnly}><CalendarDaysIcon /></Button></PopoverTrigger></TooltipTrigger><TooltipContent container={container}>{calendarLabel}</TooltipContent></Tooltip></TooltipProvider>} />
    <PopoverContent ref={popup} dir={dir} container={container} className="pk-date-popup" aria-label={calendarLabel} onOpenAutoFocus={event => { event.preventDefault(); requestAnimationFrame(() => popup.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus()); }}>
      <Calendar value={current} onValueChange={date => { if (!trigger.current?.matches(":disabled")) change(date); setOpen(false); }} locale={locale} today={today} weekStartsOn={weekStartsOn} min={props.min} max={props.max} isDateUnavailable={props.isDateUnavailable} dir={dir === "ltr" || dir === "rtl" ? dir : undefined} />
    </PopoverContent>
  </Popover></LocaleDirectionProvider>;
});

export interface TimeFieldProps extends TextValueProps {
  locale?: string | undefined;
  labels?: Partial<DateControlsLabels> | undefined;
  hourCycle?: 12 | 24 | undefined;
  min?: LocalTime | undefined;
  max?: LocalTime | undefined;
  minuteStep?: number | undefined;
}
export const TimeField = forwardRef<HTMLInputElement, TimeFieldProps>(function TimeField({ hourCycle = 24, min, max, minuteStep = 1, locale: suppliedLocale, labels: overrides, ...props }, ref) {
  const scope = useLocale();
  const locale = suppliedLocale ?? scope.locale;
  const labels = useComponentLabels("dateControls", defaultDateControlsLabels, overrides);
  if (!Number.isInteger(minuteStep) || minuteStep < 1 || minuteStep > 60) throw new RangeError("minuteStep must be an integer from 1 to 60.");
  return <CanonicalField {...props} ref={ref} parse={text => parseLocalTime(text, hourCycle)} display={value => displayLocalTime(value, hourCycle)} validate={value => { const issue = timeValidationIssue(value, { min, max, minuteStep }); return issue ? labels.timeIssue(issue, locale) || timeIssueMessage(issue) : null; }} formatHint={labels.timeFormatHint(hourCycle)} invalidMessage={labels.invalidTime(hourCycle) || defaultDateControlsLabels.invalidTime(hourCycle)} requiredMessage={labels.required || defaultDateControlsLabels.required} placeholder={props.placeholder ?? (hourCycle === 24 ? "HH:mm" : "h:mm AM")} />;
});

export interface DateRangePreset { label: string; value: DateRange }
export interface DateRangePickerProps extends DateConstraints {
  dir?: "ltr" | "rtl" | undefined;
  labels?: Partial<DateControlsLabels> | undefined;
  label: ReactNode;
  value?: DateRange | undefined;
  defaultValue?: DateRange | undefined;
  onValueChange?: ((range: DateRange) => void) | undefined;
  startName?: string | undefined;
  endName?: string | undefined;
  form?: string | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
  locale?: string | undefined;
  today?: DateOnly | undefined;
  presets?: readonly DateRangePreset[] | undefined;
  hint?: ReactNode;
  error?: ReactNode;
  startLabel?: string | undefined;
  endLabel?: string | undefined;
  calendarLabel?: string | undefined;
  container?: HTMLElement | null | undefined;
}
const emptyRange: DateRange = { start: null, end: null };
export function DateRangePicker({ label, value, defaultValue = emptyRange, onValueChange, startName, endName, form, disabled, readOnly, required, locale: suppliedLocale, dir: suppliedDir, labels: overrides, today, presets = [], hint, error, startLabel: suppliedStartLabel, endLabel: suppliedEndLabel, calendarLabel: suppliedCalendarLabel, container, ...constraints }: DateRangePickerProps) {
  const scope = useLocale();
  const inheritedDir = useLocaleDirection();
  const locale = suppliedLocale ?? scope.locale;
  const dir = suppliedDir ?? inheritedDir;
  const labels = useComponentLabels("dateControls", defaultDateControlsLabels, overrides);
  const common = useComponentLabels("common", defaultCommonLabels);
  const startLabel = suppliedStartLabel ?? labels.start, endLabel = suppliedEndLabel ?? labels.end, calendarLabel = suppliedCalendarLabel ?? labels.rangeCalendar;
  const [local, setLocal] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [attemptError, setAttemptError] = useState<DateIssue | null>(null);
  const input = useRef<HTMLInputElement>(null), popup = useRef<HTMLDivElement>(null);
  const id = useId();
  const range = value ?? local;
  const rangeIssue = range.start && range.end ? dateRangeValidationIssue(range, constraints) : null;
  const rangeError = rangeIssue ? labels.dateIssue(rangeIssue, locale) || dateIssueMessage(rangeIssue) : null;
  const change = (next: DateRange) => { if (value === undefined) setLocal(next); setAttemptError(null); onValueChange?.(next); };
  useFormReset(input, form, () => { if (value === undefined) setLocal(defaultValue); setAttemptError(null); setOpen(false); });
  useDatePopupAvailability(input, open, setOpen, disabled, readOnly);
  const select = (date: string) => {
    if (input.current?.matches(":disabled") || input.current?.readOnly) { setOpen(false); return; }
    if (!range.start || range.end || date < range.start) { change({ start: date, end: null }); return; }
    const next = { start: range.start, end: date };
    const problem = dateRangeValidationIssue(next, constraints);
    if (problem) { setAttemptError(problem); return; }
    change(next); setOpen(false);
  };
  return <LocaleDirectionProvider dir={dir}><fieldset className="pk-date-range" dir={dir} disabled={disabled} aria-describedby={hint ? `${id}-hint` : undefined}>
    <legend className="pk-label">{label}{required ? <span className="pk-label-cue">{common.required}</span> : null}</legend>
    {hint ? <p className="pk-field-hint" id={`${id}-hint`}>{hint}</p> : null}
    <Popover open={open && !disabled && !readOnly} onOpenChange={next => setOpen(next && !input.current?.matches(":disabled"))}>
      <div className="pk-date-range-fields">
        <DateField ref={input} locale={locale} labels={labels} label={startLabel} value={range.start} onValueChange={start => change({ ...range, start })} name={startName} form={form} required={required || !!range.end} disabled={disabled} readOnly={readOnly} {...constraints} />
        <DateField locale={locale} labels={labels} label={endLabel} value={range.end} onValueChange={end => change({ ...range, end })} name={endName} form={form} required={required || !!range.start} disabled={disabled} readOnly={readOnly} {...constraints} error={error || rangeError}
          endAdornment={<TooltipProvider><Tooltip><TooltipTrigger asChild><PopoverTrigger asChild><Button className="pk-date-trigger" variant="ghost" size="sm" shape="icon" form={form} disabled={disabled || readOnly} aria-label={calendarLabel}><CalendarDaysIcon /></Button></PopoverTrigger></TooltipTrigger><TooltipContent container={container}>{calendarLabel}</TooltipContent></Tooltip></TooltipProvider>} />
      </div>
      <PopoverContent ref={popup} container={container} className="pk-date-popup" aria-label={calendarLabel} onOpenAutoFocus={event => { event.preventDefault(); requestAnimationFrame(() => popup.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus()); }}>
        {presets.length ? <div className="pk-date-presets">{presets.map(preset => <Button key={preset.label} size="sm" variant="outline" disabled={!!dateRangeValidationIssue(preset.value, constraints)} onClick={() => { if (!input.current?.matches(":disabled") && !input.current?.readOnly) change(preset.value); setOpen(false); }}>{preset.label}</Button>)}</div> : null}
        <p className="pk-date-range-status" role="status" data-error={!!attemptError || undefined}>{attemptError ? labels.dateIssue(attemptError, locale) || dateIssueMessage(attemptError) : range.start && !range.end ? labels.rangeEndPrompt(range.start, locale) : labels.rangePrompt}</p>
        <Calendar range={range} value={range.end ?? range.start} onValueChange={select} locale={locale} today={today} {...constraints} />
      </PopoverContent>
    </Popover>
  </fieldset></LocaleDirectionProvider>;
}
