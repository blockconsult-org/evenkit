"use client";

import { Combobox as Primitive } from "@base-ui/react/combobox";
import { DismissableLayer } from "@radix-ui/react-dismissable-layer";
import { foundation } from "@evenkit/tokens";
import { forwardRef, useEffect, useMemo, useRef, useState, type ComponentPropsWithoutRef, type ForwardedRef, type ReactNode } from "react";
import { Button, type ControlSize } from "./button.js";
import { classes } from "./classes.js";
import { FieldFrame, useFieldDescription, type FieldContentProps } from "./field-frame.js";
import type { ComboboxOption } from "./form-controls.js";
import { CheckIcon, ChevronDownIcon, XIcon } from "./icons.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";
import { formatNumber } from "./formatting-utils.js";
import { useValueFieldReset } from "./multi-value-reset.js";
import { appendTokens, type TokenIssue } from "./multi-value-utils.js";

export { appendTokens, type TokenIssue } from "./multi-value-utils.js";

export interface MultiValueLabels {
  selectedValues: string; showFewer: string; clearSelections: string; clearTokens: string;
  loading: string; empty: string; openOptions: string; pendingDraft: string; required: string;
  remove: (value: string) => string;
  showMore: (count: number, locale: string) => string;
  selectedCount: (count: number, locale: string) => string;
  addedCount: (count: number, maximum: number | undefined, locale: string) => string;
  duplicate: (token: string) => string;
  limit: (maximum: number, locale: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { multiValue: MultiValueLabels } }
const defaultMultiValueLabels: MultiValueLabels = {
  selectedValues: "Selected values", showFewer: "Show fewer", clearSelections: "Clear all selections", clearTokens: "Clear all tokens",
  loading: "Loading options…", empty: "No matching options.", openOptions: "Show options", pendingDraft: "Add this value with Enter or remove it before continuing.", required: "Add a value.",
  remove: value => `Remove ${value}`, showMore: (count, locale) => `+${formatNumber(count, { locale })} more`, selectedCount: (count, locale) => `${formatNumber(count, { locale })} selected`,
  addedCount: (count, maximum, locale) => maximum === undefined ? `${formatNumber(count, { locale })} added` : `${formatNumber(count, { locale })} of ${formatNumber(maximum, { locale })} added`,
  duplicate: token => `${token} is already added.`, limit: (maximum, locale) => `Add up to ${formatNumber(maximum, { locale })} values.`,
};

interface MultiValueProps extends FieldContentProps, Omit<ComponentPropsWithoutRef<"input">, "value" | "defaultValue" | "onChange" | "size" | "type" | "children"> {
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  controlSize?: ControlSize;
  maxVisible?: number;
  clearLabel?: string;
  removeLabel?: (value: string) => string;
  labels?: Partial<MultiValueLabels>;
}

function useValueField(value: readonly string[] | undefined, initial: readonly string[], onChange: MultiValueProps["onValueChange"], ref: ForwardedRef<HTMLInputElement>, form: string | undefined, reset: () => void) {
  const [local, setLocal] = useState(initial);
  const input = useRef<HTMLInputElement>(null);
  const selected = [...new Set(value ?? local)];
  useValueFieldReset(input, form, () => {
    if (value === undefined) setLocal(initial);
    reset();
  });
  return { input, selected, setInput: (node: HTMLInputElement | null) => {
    input.current = node;
    if (typeof ref === "function") return ref(node);
    if (ref) ref.current = node;
  }, change: (next: readonly string[]) => {
    const unique = [...new Set(next)];
    if (value === undefined) setLocal(unique);
    onChange?.(unique);
  } };
}

function Selections({ values, labelFor, disabled, readOnly, maxVisible = 3, removeLabel, onRemove, input, labels, locale }: {
  values: readonly string[]; labelFor: (value: string) => string; disabled: boolean; readOnly: boolean;
  maxVisible?: number; removeLabel?: (value: string) => string; onRemove: (value: string) => void;
  input: { current: HTMLInputElement | null };
  labels: MultiValueLabels; locale: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const count = Math.max(1, Math.floor(maxVisible));
  const visible = expanded ? values : values.slice(0, count);
  if (!values.length) return null;
  return <div className="pk-multi-selections">
    <ul className="pk-multi-tokens" role="list" aria-label={labels.selectedValues}>{visible.map(value => <li className="pk-multi-token" key={value}>
      <span><bdi>{labelFor(value)}</bdi></span>
      {!readOnly ? <button type="button" className="pk-multi-remove" disabled={disabled} aria-label={(removeLabel ?? labels.remove)(labelFor(value))} onClick={() => { onRemove(value); input.current?.focus(); }}><XIcon size="sm" /></button> : null}
    </li>)}</ul>
    {values.length > count ? <Button type="button" size="sm" variant="ghost" disabled={disabled} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><bdi>{expanded ? labels.showFewer : labels.showMore(values.length - count, locale)}</bdi></Button> : null}
  </div>;
}

export interface MultiSelectProps extends MultiValueProps {
  options: readonly ComboboxOption[];
  loading?: boolean;
  loadingMessage?: ReactNode;
  emptyMessage?: ReactNode;
  openLabel?: string;
  onSearchChange?: (query: string) => void;
  container?: ComponentPropsWithoutRef<typeof Primitive.Portal>["container"];
}

const EMPTY_VALUES: readonly string[] = [];

export const MultiSelect = forwardRef<HTMLInputElement, MultiSelectProps>(function MultiSelect({
  options, value, defaultValue = EMPTY_VALUES, onValueChange, label, hint, error, optional, fieldClassName, id, name, form,
  required, disabled = false, readOnly = false, controlSize = "md", maxVisible, clearLabel, removeLabel, labels: overrides,
  loading = false, loadingMessage, emptyMessage, openLabel, onSearchChange, container,
  "aria-describedby": describedBy, "aria-invalid": invalid, className, onKeyDown, ...inputProps
}, ref) {
  const labels = useComponentLabels("multiValue", defaultMultiValueLabels, overrides);
  const { locale } = useLocale();
  const inheritedDir = useLocaleDirection();
  const dir = inputProps.dir ?? inheritedDir;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const actions = useRef<Primitive.Root.Actions>(null);
  const state = useValueField(value, defaultValue, onValueChange, ref, form, () => { setQuery(""); setOpen(false); });
  const description = useFieldDescription({ id, hint, error, describedBy });
  const labelId = `${description.controlId}-label`;
  const distinctOptions = useMemo(() => options.filter((option, index) => options.findIndex(item => item.value === option.value) === index), [options]);
  const items = useMemo(() => Primitive.createItems(distinctOptions, { getValue: item => item.value, getLabel: item => item.label }), [distinctOptions]);
  const labelFor = (item: string) => options.find(option => option.value === item)?.label ?? item;
  useEffect(() => { if (disabled || readOnly) setOpen(false); }, [disabled, readOnly]);
  useEffect(() => {
    if (!open) return;
    const observer = new MutationObserver(() => { if (state.input.current?.matches(":disabled")) setOpen(false); });
    let ancestor = state.input.current?.parentElement;
    while (ancestor) {
      if (ancestor instanceof HTMLFieldSetElement) observer.observe(ancestor, { attributes: true, attributeFilter: ["disabled"] });
      ancestor = ancestor.parentElement;
    }
    return () => observer.disconnect();
  }, [open, state.input]);
  return <LocaleDirectionProvider dir={dir}><Primitive.Root multiple items={items} value={state.selected} onValueChange={(next, details) => {
      // Escape dismisses search; removing every selection is an explicit action.
      if (details.reason === "escape-key" || disabled || readOnly || state.input.current?.matches(":disabled")) { details.cancel(); return; }
      state.change(next); setQuery("");
    }}
    inputValue={query} onInputValueChange={next => { setQuery(next); onSearchChange?.(next); }}
    open={open && !disabled && !readOnly} onOpenChange={next => setOpen(next && !disabled && !readOnly && !state.input.current?.matches(":disabled"))} actionsRef={actions}
    name={name} form={form} required={required} disabled={disabled} readOnly={readOnly}>
    <FieldFrame dir={dir} label={<span id={labelId}>{label}</span>} hint={hint} error={error} optional={optional ?? false} fieldClassName={classes("pk-multi-field", fieldClassName)} description={description} required={required}>
      <Selections labels={labels} locale={locale} values={state.selected} labelFor={labelFor} disabled={disabled} readOnly={readOnly} {...(maxVisible !== undefined ? { maxVisible } : {})} {...(removeLabel ? { removeLabel } : {})} input={state.input} onRemove={item => state.change(state.selected.filter(value => value !== item))} />
      <Primitive.InputGroup className="pk-combobox-control" data-size={controlSize} data-disabled={disabled || undefined} data-readonly={readOnly || undefined} data-invalid={description.hasError || invalid === true || invalid === "true" || undefined}>
        <Primitive.Input {...inputProps} dir={dir} id={description.controlId} ref={state.setInput} form={form} className={classes("pk-input pk-combobox-input", className)} data-size={controlSize}
          aria-labelledby={inputProps["aria-labelledby"] ?? (inputProps["aria-label"] ? undefined : labelId)} aria-describedby={description.descriptionIds}
          aria-invalid={description.hasError ? true : invalid} aria-busy={loading} onKeyDown={event => {
            onKeyDown?.(event);
            if (!event.defaultPrevented && !event.nativeEvent.isComposing && event.key === "Backspace" && !query && !readOnly && !disabled && state.selected.length) {
              event.preventDefault(); state.change(state.selected.slice(0, -1));
            }
          }} />
        <span className="pk-combobox-actions">
          {state.selected.length && !readOnly ? <Primitive.Clear className="pk-combobox-action" aria-label={clearLabel ?? labels.clearSelections}><XIcon size="sm" /></Primitive.Clear> : null}
          {!readOnly ? <Primitive.Trigger className="pk-combobox-action pk-combobox-trigger" aria-label={openLabel ?? labels.openOptions}><ChevronDownIcon size="sm" /></Primitive.Trigger> : null}
        </span>
      </Primitive.InputGroup>
      <span className="pk-multi-count" role="status" dir="auto">{labels.selectedCount(state.selected.length, locale)}</span>
    </FieldFrame>
    <Primitive.Portal container={container}><Primitive.Positioner className="pk-combobox-positioner" sideOffset={Number.parseFloat(foundation.space["1_5"])} collisionPadding={Number.parseFloat(foundation.space["3"])} align="start">
      <DismissableLayer asChild onEscapeKeyDown={event => { event.preventDefault(); actions.current?.close(); }}><Primitive.Popup className="pk-combobox-popup" dir={dir}>
        <Primitive.Status>{loading ? <div className="pk-combobox-notice">{loadingMessage === undefined ? labels.loading : loadingMessage}</div> : null}</Primitive.Status>
        <Primitive.Empty>{!loading ? <div className="pk-combobox-notice">{emptyMessage === undefined ? labels.empty : emptyMessage}</div> : null}</Primitive.Empty>
        <Primitive.List className="pk-combobox-list">{(option: ComboboxOption) => <Primitive.Item key={option.value} value={option.value} disabled={option.disabled ?? false} className="pk-combobox-option" aria-label={option.label}>
          <span className="pk-combobox-option-copy"><span><bdi>{option.label}</bdi></span>{option.description ? <span className="pk-combobox-option-description"><bdi>{option.description}</bdi></span> : null}</span>
          <Primitive.ItemIndicator className="pk-combobox-check"><CheckIcon size="sm" /></Primitive.ItemIndicator>
        </Primitive.Item>}</Primitive.List>
      </Primitive.Popup></DismissableLayer>
    </Primitive.Positioner></Primitive.Portal>
  </Primitive.Root></LocaleDirectionProvider>;
});

export interface TokenInputProps extends MultiValueProps {
  caseSensitive?: boolean;
  maxTokens?: number;
  validateToken?: (token: string) => string | undefined;
  onReject?: (issues: readonly TokenIssue[]) => void;
  separators?: readonly string[];
}
type TokenNotice = { reason: "duplicate"; token: string } | { reason: "limit"; maximum: number } | { reason: "invalid"; message: string };

export const TokenInput = forwardRef<HTMLInputElement, TokenInputProps>(function TokenInput({
  value, defaultValue = EMPTY_VALUES, onValueChange, label, hint, error, optional, fieldClassName, id, name, form,
  required = false, disabled = false, readOnly = false, controlSize = "md", maxVisible, clearLabel, removeLabel, labels: overrides,
  caseSensitive = false, maxTokens, validateToken, onReject, separators = [",", ";", "\n"], className,
  "aria-describedby": describedBy, "aria-invalid": invalid, onKeyDown, onBlur, onPaste, onInvalid, ...inputProps
}, ref) {
  const labels = useComponentLabels("multiValue", defaultMultiValueLabels, overrides);
  const { locale } = useLocale();
  const inheritedDir = useLocaleDirection();
  const dir = inputProps.dir ?? inheritedDir;
  const [draft, setDraft] = useState("");
  const [issues, setIssues] = useState<readonly TokenNotice[]>([]);
  const [validationShown, setValidationShown] = useState(false);
  const state = useValueField(value, defaultValue, onValueChange, ref, form, () => { setDraft(""); setIssues([]); setValidationShown(false); });
  const validation = draft.trim() ? labels.pendingDraft || defaultMultiValueLabels.pendingDraft : required && state.selected.length === 0 ? labels.required || defaultMultiValueLabels.required : "";
  const issue = issues.map(item => item.reason === "duplicate" ? labels.duplicate(item.token) : item.reason === "limit" ? labels.limit(item.maximum, locale) : item.message).join(" ");
  const shownError = error || issue || (validationShown ? validation : "");
  const description = useFieldDescription({ id, hint, error: shownError, describedBy });
  function add(text: string) {
    const candidates = separators.reduce((parts, separator) => parts.flatMap(part => separator ? part.split(separator) : [part]), [text]);
    const result = appendTokens(state.selected, candidates, { caseSensitive, ...(maxTokens !== undefined ? { maxTokens } : {}), ...(validateToken ? { validate: validateToken } : {}) });
    if (result.values.length !== state.selected.length) state.change(result.values);
    setIssues(result.issues.map(item => item.reason === "duplicate" ? { reason: "duplicate", token: item.token } : item.reason === "limit" ? { reason: "limit", maximum: maxTokens ?? state.selected.length } : { reason: "invalid", message: item.message }));
    setValidationShown(false);
    // Rejected values stay editable; duplicates are already represented by a token.
    setDraft(result.issues.filter(item => item.reason !== "duplicate").map(item => item.token).join(", "));
    if (result.issues.length) onReject?.(result.issues);
  }
  useEffect(() => {
    state.input.current?.setCustomValidity(disabled || readOnly ? "" : validation);
  }, [validation, disabled, readOnly, state.input]);
  return <FieldFrame dir={dir} label={label} hint={hint} error={shownError} optional={optional ?? false} fieldClassName={classes("pk-multi-field", fieldClassName)} description={description} required={required}>
    <Selections labels={labels} locale={locale} values={state.selected} labelFor={value => value} disabled={disabled} readOnly={readOnly} {...(maxVisible !== undefined ? { maxVisible } : {})} {...(removeLabel ? { removeLabel } : {})} input={state.input} onRemove={item => { state.change(state.selected.filter(value => value !== item)); setIssues([]); setValidationShown(false); }} />
    <div className="pk-combobox-control" data-size={controlSize} data-disabled={disabled || undefined} data-readonly={readOnly || undefined} data-invalid={description.hasError || invalid === true || invalid === "true" || undefined}>
      <input {...inputProps} dir={dir} ref={state.setInput} id={description.controlId} form={form} className={classes("pk-input pk-combobox-input", className)} data-size={controlSize}
        value={draft} disabled={disabled} readOnly={readOnly} required={required && state.selected.length === 0} aria-required={required} aria-describedby={description.descriptionIds} aria-invalid={description.hasError ? true : invalid}
        onInvalid={event => { onInvalid?.(event); if (!event.defaultPrevented) setValidationShown(true); }}
        onChange={event => { setDraft(event.currentTarget.value); setIssues([]); setValidationShown(false); }}
        onBlur={event => { onBlur?.(event); if (!event.defaultPrevented && !disabled && !readOnly && !event.currentTarget.matches(":disabled") && draft.trim()) add(draft); }}
        onKeyDown={event => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.nativeEvent.isComposing || disabled || readOnly) return;
          if ((event.key === "Enter" || separators.includes(event.key)) && draft.trim()) { event.preventDefault(); add(draft); }
          else if (event.key === "Backspace" && !draft && state.selected.length) { event.preventDefault(); state.change(state.selected.slice(0, -1)); setIssues([]); setValidationShown(false); }
        }}
        onPaste={event => {
          onPaste?.(event);
          if (event.defaultPrevented || disabled || readOnly) return;
          const text = event.clipboardData.getData("text");
          if (separators.some(separator => separator && text.includes(separator))) {
            event.preventDefault();
            const start = event.currentTarget.selectionStart ?? draft.length;
            const end = event.currentTarget.selectionEnd ?? start;
            add(draft.slice(0, start) + text + draft.slice(end));
          }
        }} />
      {state.selected.length && !readOnly ? <button type="button" disabled={disabled} className="pk-combobox-action" aria-label={clearLabel ?? labels.clearTokens} onClick={() => { state.change([]); setIssues([]); setValidationShown(false); state.input.current?.focus(); }}><XIcon size="sm" /></button> : null}
    </div>
    {name ? state.selected.map(item => <input key={item} type="hidden" name={name} form={form} value={item} disabled={disabled} />) : null}
    <span className="pk-multi-count" role="status" dir="auto">{labels.addedCount(state.selected.length, maxTokens, locale)}</span>
  </FieldFrame>;
});
