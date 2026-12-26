"use client";

import { forwardRef, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { classes } from "./classes.js";
import { FieldFrame, useFieldDescription } from "./field-frame.js";
import { Input, type TextFieldProps } from "./field.js";
import { useComponentLabels, useLocaleDirection } from "./localization.js";

export interface OtpFieldMessages {
  invalidNumeric: (length: number) => string;
  invalidAlphanumeric: (length: number) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { otpField: OtpFieldMessages } }
const defaultMessages: OtpFieldMessages = {
  invalidNumeric: length => `Enter a ${length}-digit code.`,
  invalidAlphanumeric: length => `Enter a ${length}-character code using letters and numbers.`,
};

export type OtpCodeType = "numeric" | "alphanumeric";

export interface OtpFieldProps extends Omit<TextFieldProps,
  "type" | "inputMode" | "pattern" | "minLength" | "maxLength" | "value" | "defaultValue" | "onChange" | "startAdornment" | "endAdornment"
> {
  /** The code stays a string so leading zeroes survive native submission. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Integer from 1 through 12. */
  length?: number;
  codeType?: OtpCodeType;
  /** Add a decorative divider after each group. Zero removes the dividers. */
  groupSize?: number;
  invalidMessage?: string;
}

/** One visible native input owns editing, selection, autofill, validation and submission. */
export const OtpField = forwardRef<HTMLInputElement, OtpFieldProps>(function OtpField(
  { value, defaultValue = "", onValueChange, length = 6, codeType = "numeric", groupSize = 3,
    label, hint, error, optional = false, fieldClassName, id, className, style, dir: suppliedDirection,
    required, disabled, readOnly, form, autoComplete = "one-time-code", invalidMessage,
    onInvalid, onPaste, "aria-describedby": describedBy, "aria-invalid": invalid, ...props }, ref,
) {
  const scopeDirection = useLocaleDirection();
  const dir = suppliedDirection ?? scopeDirection;
  const messages = useComponentLabels("otpField", defaultMessages);
  if (!Number.isInteger(length) || length < 1 || length > 12) throw new RangeError("OtpField length must be an integer from 1 through 12.");
  if (!Number.isInteger(groupSize) || groupSize < 0 || groupSize > 12) throw new RangeError("OtpField groupSize must be an integer from 0 through 12.");
  const [localValue, setLocalValue] = useState(defaultValue);
  const [showValidation, setShowValidation] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const code = value ?? localValue;
  const pattern = `${codeType === "numeric" ? "[0-9]" : "[a-zA-Z0-9]"}{${length}}`;
  const valid = (code === "" && !required) || new RegExp(`^(?:${pattern})$`).test(code);
  const feedback = error ?? (showValidation && !valid && !disabled && !readOnly
    ? invalidMessage ?? (codeType === "numeric" ? messages.invalidNumeric(length) : messages.invalidAlphanumeric(length))
    : undefined);
  const description = useFieldDescription({ id, hint, error: feedback, describedBy });
  const latestReset = useRef(() => {});
  latestReset.current = () => { setShowValidation(false); if (value === undefined) setLocalValue(defaultValue); };
  const setInput = useCallback((node: HTMLInputElement | null) => {
    input.current = node;
    if (typeof ref === "function") {
      const cleanup: unknown = ref(node);
      if (typeof cleanup === "function") return () => { input.current = null; cleanup(); };
    } else if (ref) ref.current = node;
  }, [ref]);
  useEffect(() => {
    const owner = input.current?.form;
    if (!owner) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const reset = (event: Event) => {
      // A microtask can run before React's delegated reset handler cancels the event.
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (!event.defaultPrevented) latestReset.current();
      }, 0);
      timers.add(timer);
    };
    owner.addEventListener("reset", reset);
    return () => { owner.removeEventListener("reset", reset); timers.forEach(clearTimeout); };
  }, [form]);
  function change(next: string) {
    if (value === undefined) setLocalValue(next);
    onValueChange?.(next);
  }
  const dividers = groupSize ? Array.from({ length: Math.floor((length - 1) / groupSize) }, (_, index) => (index + 1) * groupSize) : [];
  return <div className="pk-otp-field" dir={dir}>
    <FieldFrame label={label} hint={hint} error={feedback} optional={optional} fieldClassName={fieldClassName} description={description} required={required} dir={dir}>
      <div className="pk-otp-control" dir="ltr" style={{ "--pk-otp-length": length } as CSSProperties}>
        <Input {...props} ref={setInput} id={description.controlId} type="text" inputMode={codeType === "numeric" ? "numeric" : "text"}
          autoComplete={autoComplete} autoCapitalize="off" spellCheck={false} dir="ltr" form={form}
          required={required} disabled={disabled} readOnly={readOnly} value={code} pattern={pattern} minLength={length} maxLength={length}
          className={classes("pk-otp-input", className)} style={style} aria-describedby={description.descriptionIds}
          aria-invalid={description.hasError ? true : invalid}
          onChange={event => change(event.currentTarget.value)}
          onInvalid={event => { onInvalid?.(event); if (!event.defaultPrevented) setShowValidation(true); }}
          onPaste={event => {
            onPaste?.(event);
            if (event.defaultPrevented || disabled || readOnly || event.currentTarget.matches(":disabled")) return;
            const pasted = event.clipboardData.getData("text").replace(/[\s-]/g, "");
            if (!pasted) return;
            event.preventDefault();
            const node = event.currentTarget;
            const start = node.selectionStart ?? code.length;
            const end = node.selectionEnd ?? code.length;
            const insertion = pasted.slice(0, Math.max(0, length - code.length + end - start));
            change(`${code.slice(0, start)}${insertion}${code.slice(end)}`);
            queueMicrotask(() => {
              if (input.current === node && node.ownerDocument.activeElement === node) node.setSelectionRange(start + insertion.length, start + insertion.length);
            });
          }} />
        {dividers.map(offset => <span key={offset} className="pk-otp-divider" aria-hidden="true" style={{ "--pk-otp-offset": offset } as CSSProperties} />)}
      </div>
    </FieldFrame>
  </div>;
});
