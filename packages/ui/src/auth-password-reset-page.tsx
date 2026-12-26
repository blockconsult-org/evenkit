"use client";

import { AuthAdditionalMethods, AuthErrorSummary, AuthLayout, AuthSuccess } from "./auth-layout.js";
import { Button } from "./button.js";
import { TextField } from "./field.js";
import { MailIcon } from "./icons.js";
import { emailIssue, formString, useAuthSubmission } from "./use-auth-submission.js";
import { defaultAuthLabels } from "./auth-labels.js";
import { useComponentLabels } from "./localization.js";
import type { AuthSubmissionContext, AuthPageProps, AuthResult, PasswordResetField, PasswordResetValues } from "./auth-types.js";

export interface PasswordResetPageProps extends AuthPageProps {
  onSubmit: (values: PasswordResetValues, context: AuthSubmissionContext) => Promise<AuthResult<PasswordResetField>>;
}

export function PasswordResetPage({ onSubmit, contextKey, brand, title, description, footer, successFooter, additionalMethods, contentAs = "main", headingAs = "h1", className, labels: overrides, dir }: PasswordResetPageProps) {
  const labels = useComponentLabels("auth", defaultAuthLabels, overrides);
  const submission = useAuthSubmission<PasswordResetValues, PasswordResetField>({
    onSubmit,
    contextKey, labels,
    getValues(form) { return { email: formString(new FormData(form), "email").trim() }; },
    validate(values) {
      const invalidEmail = emailIssue(values.email);
      return invalidEmail ? { email: invalidEmail } : {};
    },
    fieldOrder: ["email"],
    successMessage: labels.resetSuccess,
    useResultMessage: false,
  });

  return (
    <AuthLayout dir={dir} brand={brand} title={title === undefined ? labels.resetTitle : title} description={description === undefined && !submission.succeeded ? labels.resetDescription : description} footer={footer} contentAs={contentAs} headingAs={headingAs} className={className}>
      {submission.succeeded ? <AuthSuccess ref={submission.messageRef} message={submission.successMessage} footer={successFooter} /> : (
        <>
          <form ref={submission.formRef} className="pk-auth-form" aria-label={labels.resetForm} aria-busy={submission.pending || undefined} method="post" noValidate onSubmit={submission.handleSubmit}>
            {submission.error ? <AuthErrorSummary ref={submission.messageRef} message={submission.error} /> : null}
            <TextField label={labels.email} name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} required readOnly={submission.pending} error={submission.fieldErrors.email} startAdornment={<MailIcon />} />
            <Button type="submit" loading={submission.pending} fullWidth>{labels.resetSubmit}</Button>
            {submission.pending ? <Button type="button" variant="secondary" onClick={submission.cancel}>{labels.cancelRequest}</Button> : null}
          </form>
          <AuthAdditionalMethods>{additionalMethods}</AuthAdditionalMethods>
        </>
      )}
    </AuthLayout>
  );
}
