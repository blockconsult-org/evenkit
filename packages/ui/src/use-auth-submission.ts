"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { AuthResult, AuthSubmissionContext } from "./auth-types.js";
import { defaultAuthLabels, type AuthFeedback, type AuthLabels } from "./auth-labels.js";
import { useComponentLabels } from "./localization.js";

interface SubmissionState<Field extends string> {
  pending: boolean;
  succeeded: boolean;
  error: AuthFeedback | undefined;
  successMessage: string | null;
  fieldErrors: Partial<Record<Field, AuthFeedback>>;
}

interface SubmissionOptions<Values, Field extends string> {
  onSubmit: (values: Values, context: AuthSubmissionContext) => Promise<AuthResult<Field>>;
  contextKey?: string | number | undefined;
  getValues: (form: HTMLFormElement) => Values;
  validate: (values: Values) => Partial<Record<Field, AuthFeedback>>;
  fieldOrder: readonly Field[];
  successMessage: string;
  requireSuccessMessage?: boolean;
  useResultMessage?: boolean;
  enabled?: boolean;
  labels?: Partial<AuthLabels>;
}

type FocusTarget<Field extends string> = { kind: "field"; field: Field } | { kind: "message" };

export function useAuthSubmission<Values, Field extends string>({ onSubmit, getValues, validate, fieldOrder, successMessage, requireSuccessMessage = false, useResultMessage = true, enabled = true, contextKey, labels: overrides }: SubmissionOptions<Values, Field>) {
  const labels = useComponentLabels("auth", defaultAuthLabels, overrides);
  const formRef = useRef<HTMLFormElement>(null);
  const messageRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(true);
  const busy = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const completed = useRef(false);
  const requestId = useRef(0);
  const [state, setState] = useState<SubmissionState<Field>>({ pending: false, succeeded: false, error: undefined, successMessage: null, fieldErrors: {} });
  const [focusRequest, setFocusRequest] = useState<{ target: FocusTarget<Field>; request: number }>();

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      requestId.current += 1;
      controller.current?.abort();
      busy.current = false;
    };
  }, []);

  useEffect(() => {
    requestId.current += 1;
    controller.current?.abort();
    busy.current = false;
    completed.current = false;
    setState({ pending: false, succeeded: false, error: undefined, successMessage: null, fieldErrors: {} });
    setFocusRequest(undefined);
  }, [enabled, contextKey]);

  useEffect(() => {
    if (!focusRequest) return;
    if (focusRequest.target.kind === "message") {
      messageRef.current?.focus();
      return;
    }
    const field = formRef.current?.elements.namedItem(focusRequest.target.field);
    if (field instanceof HTMLElement) field.focus();
  }, [focusRequest]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || completed.current || !enabled) return;
    busy.current = true;
    const currentRequest = ++requestId.current;
    const form = event.currentTarget;
    const isCurrent = () => mounted.current && requestId.current === currentRequest;

    function focusErrors(fieldErrors: Partial<Record<Field, AuthFeedback>>) {
      const firstField = fieldOrder.find((field) => Boolean(fieldErrors[field]));
      setFocusRequest({ target: firstField ? { kind: "field", field: firstField } : { kind: "message" }, request: currentRequest });
    }

    try {
      const values = getValues(form);
      const localErrors = validate(values);
      if (fieldOrder.some((field) => Boolean(localErrors[field]))) {
        if (isCurrent()) {
          setState({ pending: false, succeeded: false, error: undefined, successMessage: null, fieldErrors: localErrors });
          focusErrors(localErrors);
        }
        return;
      }
      setState({ pending: true, succeeded: false, error: undefined, successMessage: null, fieldErrors: {} });
      controller.current = new AbortController();
      const result = await onSubmit(values, { signal: controller.current.signal });
      if (!isCurrent()) return;

      if (result.status === "error") {
        const fieldErrors: Partial<Record<Field, string>> = {};
        for (const field of fieldOrder) {
          const message = result.error.fieldErrors?.[field];
          if (typeof message === "string" && message.trim()) fieldErrors[field] = message;
        }
        const message: AuthFeedback = typeof result.error.message === "string" && result.error.message.trim() ? result.error.message : { kind: "builtin", key: "requestFailed" };
        setState({ pending: false, succeeded: false, error: message, successMessage: null, fieldErrors });
        focusErrors(fieldErrors);
        return;
      }
      if (result.status !== "success" || (requireSuccessMessage && (typeof result.message !== "string" || !result.message.trim()))) {
        throw new Error("Invalid authentication callback result.");
      }

      for (const name of ["password", "confirmPassword"]) {
        const field = form.elements.namedItem(name);
        if (field instanceof HTMLInputElement) field.value = "";
      }
      completed.current = true;
      const providedMessage = typeof result.message === "string" && result.message.trim() ? result.message : null;
      setState({ pending: false, succeeded: true, error: undefined, successMessage: useResultMessage ? providedMessage : null, fieldErrors: {} });
      setFocusRequest({ target: { kind: "message" }, request: currentRequest });
    } catch {
      if (isCurrent()) {
        setState({ pending: false, succeeded: false, error: { kind: "builtin", key: "requestFailed" }, successMessage: null, fieldErrors: {} });
        setFocusRequest({ target: { kind: "message" }, request: currentRequest });
      }
    } finally {
      if (requestId.current === currentRequest) busy.current = false;
    }
  }

  function cancel() {
    controller.current?.abort();
    requestId.current += 1;
    busy.current = false;
    completed.current = false;
    setState({ pending: false, succeeded: false, error: { kind: "builtin", key: "cancelled" }, successMessage: null, fieldErrors: {} });
    setFocusRequest({ target: { kind: "message" }, request: requestId.current });
  }

  const resolve = (feedback: AuthFeedback | undefined) => {
    if (typeof feedback === "string" || feedback === undefined) return feedback;
    const message = labels[feedback.key];
    return message.trim() ? message : defaultAuthLabels[feedback.key];
  };
  const fieldErrors: Partial<Record<Field, string>> = {};
  for (const field of fieldOrder) {
    const message = resolve(state.fieldErrors[field]);
    if (message !== undefined) fieldErrors[field] = message;
  }
  return { ...state, error: resolve(state.error), successMessage: state.successMessage ?? successMessage, fieldErrors, formRef, messageRef, handleSubmit, cancel };
}

export function formString(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}

export function emailIssue(email: string): Exclude<AuthFeedback, string> | undefined {
  if (!email) return { kind: "builtin", key: "requiredEmail" };
  const input = document.createElement("input");
  input.type = "email";
  input.value = email;
  return input.validity.typeMismatch ? { kind: "builtin", key: "invalidEmail" } : undefined;
}
