"use client";

import { AuthAdditionalMethods, AuthErrorSummary, AuthLayout, AuthSuccess } from "./auth-layout.js";
import { Button } from "./button.js";
import { CircleAlertIcon } from "./icons.js";
import { PasswordField } from "./form-controls.js";
import { formString, useAuthSubmission } from "./use-auth-submission.js";
import { defaultAuthLabels, type AuthFeedback } from "./auth-labels.js";
import { useComponentLabels } from "./localization.js";
import { useCallback, useEffect, useRef, type ReactNode } from "react";
import type { AuthSubmissionContext, AuthPageProps, AuthResult, NewPasswordField, NewPasswordValues, PasswordPolicyProps } from "./auth-types.js";

export interface NewPasswordPageProps extends AuthPageProps, PasswordPolicyProps {
  onSubmit: (values: NewPasswordValues, context: AuthSubmissionContext) => Promise<AuthResult<NewPasswordField>>;
  recoveryState?: "ready" | "expired" | "invalid";
  requestResetLink?: ReactNode;
}

interface NewPasswordFormValues extends NewPasswordValues { confirmPassword: string }

export function NewPasswordPage({ onSubmit, contextKey, validatePassword, passwordHint, recoveryState = "ready", requestResetLink, brand, title, description, footer, successFooter, additionalMethods, contentAs = "main", headingAs = "h1", className, labels: overrides, dir }: NewPasswordPageProps) {
  const labels = useComponentLabels("auth", defaultAuthLabels, overrides);
  const submission = useAuthSubmission<NewPasswordFormValues, NewPasswordField>({
    onSubmit: ({ password }, context) => onSubmit({ password }, context),
    contextKey, labels,
    getValues(form) {
      const data = new FormData(form);
      return { password: formString(data, "password"), confirmPassword: formString(data, "confirmPassword") };
    },
    validate(values) {
      const errors: Partial<Record<NewPasswordField, AuthFeedback>> = {};
      if (!values.password) errors.password = { kind: "builtin", key: "requiredPassword" };
      else {
        const policyError = validatePassword?.(values.password);
        if (policyError?.trim()) errors.password = policyError;
      }
      if (!values.confirmPassword) errors.confirmPassword = { kind: "builtin", key: "requiredConfirmation" };
      else if (values.password !== values.confirmPassword) errors.confirmPassword = { kind: "builtin", key: "passwordMismatch" };
      return errors;
    },
    fieldOrder: ["password", "confirmPassword"],
    successMessage: labels.newPasswordSuccess,
    enabled: recoveryState === "ready",
  });
  const recoveryNoticeRef = useRef<HTMLDivElement>(null);
  const previousRecoveryState = useRef(recoveryState);
  const removedFormHeldFocus = useRef(false);
  const formRef = submission.formRef;
  const captureFormRef = useCallback((node: HTMLFormElement | null) => {
    const currentForm = formRef.current;
    if (node === null && currentForm) {
      // Ref detachment runs before removal, while the focused input can still be identified.
      const activeElement = currentForm.ownerDocument.activeElement;
      removedFormHeldFocus.current = activeElement !== null && currentForm.contains(activeElement);
    }
    formRef.current = node;
  }, [formRef]);

  useEffect(() => {
    const changedFromReady = previousRecoveryState.current === "ready" && recoveryState !== "ready";
    previousRecoveryState.current = recoveryState;
    const shouldRecoverFocus = changedFromReady && removedFormHeldFocus.current;
    removedFormHeldFocus.current = false;
    const notice = recoveryNoticeRef.current;
    if (!shouldRecoverFocus || !notice) return;
    const activeElement = notice.ownerDocument.activeElement;
    if (activeElement === null || activeElement === notice.ownerDocument.body) notice.focus();
  });

  return (
    <AuthLayout dir={dir} brand={brand} title={title === undefined ? labels.newPasswordTitle : title} description={description === undefined && recoveryState === "ready" && !submission.succeeded ? labels.newPasswordDescription : description} footer={footer} contentAs={contentAs} headingAs={headingAs} className={className}>
      {recoveryState !== "ready" ? (
        <div ref={recoveryNoticeRef} className="pk-auth-recovery" role="status" tabIndex={-1}>
          <CircleAlertIcon size="lg" />
          <p>{recoveryState === "expired" ? labels.expiredRecovery : labels.invalidRecovery}</p>
          {requestResetLink ? <div>{requestResetLink}</div> : null}
        </div>
      ) : submission.succeeded ? <AuthSuccess ref={submission.messageRef} message={submission.successMessage} footer={successFooter} /> : (
        <>
          <form ref={captureFormRef} className="pk-auth-form" aria-label={labels.newPasswordForm} aria-busy={submission.pending || undefined} method="post" noValidate onSubmit={submission.handleSubmit}>
            {submission.error ? <AuthErrorSummary ref={submission.messageRef} message={submission.error} /> : null}
            <PasswordField label={labels.password} name="password" autoComplete="new-password" required readOnly={submission.pending} hint={passwordHint} error={submission.fieldErrors.password} />
            <PasswordField label={labels.confirmPassword} name="confirmPassword" autoComplete="new-password" required readOnly={submission.pending} error={submission.fieldErrors.confirmPassword} showLabel={labels.showConfirmPassword} hideLabel={labels.hideConfirmPassword} />
            <Button type="submit" loading={submission.pending} fullWidth>{labels.newPasswordSubmit}</Button>
            {submission.pending ? <Button type="button" variant="secondary" onClick={submission.cancel}>{labels.cancelRequest}</Button> : null}
          </form>
          <AuthAdditionalMethods>{additionalMethods}</AuthAdditionalMethods>
        </>
      )}
    </AuthLayout>
  );
}
