"use client";

import { AuthAdditionalMethods, AuthErrorSummary, AuthLayout, AuthSuccess } from "./auth-layout.js";
import { Button } from "./button.js";
import { TextField } from "./field.js";
import { MailIcon } from "./icons.js";
import { PasswordField } from "./form-controls.js";
import { emailIssue, formString, useAuthSubmission } from "./use-auth-submission.js";
import { defaultAuthLabels, type AuthFeedback } from "./auth-labels.js";
import { useComponentLabels } from "./localization.js";
import type { AuthSubmissionContext, AuthPageProps, PasswordPolicyProps, SignupField, SignupResult, SignupValues } from "./auth-types.js";

export interface SignupPageProps extends AuthPageProps, PasswordPolicyProps {
  onSubmit: (values: SignupValues, context: AuthSubmissionContext) => Promise<SignupResult>;
}

interface SignupFormValues extends SignupValues { confirmPassword: string }

export function SignupPage({ onSubmit, contextKey, validatePassword, passwordHint, brand, title, description, footer, successFooter, additionalMethods, contentAs = "main", headingAs = "h1", className, labels: overrides, dir }: SignupPageProps) {
  const labels = useComponentLabels("auth", defaultAuthLabels, overrides);
  const submission = useAuthSubmission<SignupFormValues, SignupField>({
    onSubmit: ({ email, password }, context) => onSubmit({ email, password }, context),
    contextKey, labels,
    getValues(form) {
      const data = new FormData(form);
      return { email: formString(data, "email").trim(), password: formString(data, "password"), confirmPassword: formString(data, "confirmPassword") };
    },
    validate(values) {
      const errors: Partial<Record<SignupField, AuthFeedback>> = {};
      const invalidEmail = emailIssue(values.email);
      if (invalidEmail) errors.email = invalidEmail;
      if (!values.password) errors.password = { kind: "builtin", key: "requiredPassword" };
      else {
        const policyError = validatePassword?.(values.password);
        if (policyError?.trim()) errors.password = policyError;
      }
      if (!values.confirmPassword) errors.confirmPassword = { kind: "builtin", key: "requiredConfirmation" };
      else if (values.password !== values.confirmPassword) errors.confirmPassword = { kind: "builtin", key: "passwordMismatch" };
      return errors;
    },
    fieldOrder: ["email", "password", "confirmPassword"],
    successMessage: "",
    requireSuccessMessage: true,
  });

  return (
    <AuthLayout dir={dir} brand={brand} title={title === undefined ? labels.signupTitle : title} description={description === undefined && !submission.succeeded ? labels.signupDescription : description} footer={footer} contentAs={contentAs} headingAs={headingAs} className={className}>
      {submission.succeeded ? <AuthSuccess ref={submission.messageRef} message={submission.successMessage} footer={successFooter} /> : (
        <>
          <form ref={submission.formRef} className="pk-auth-form" aria-label={labels.signupForm} aria-busy={submission.pending || undefined} method="post" noValidate onSubmit={submission.handleSubmit}>
            {submission.error ? <AuthErrorSummary ref={submission.messageRef} message={submission.error} /> : null}
            <TextField label={labels.email} name="email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} required readOnly={submission.pending} error={submission.fieldErrors.email} startAdornment={<MailIcon />} />
            <PasswordField label={labels.password} name="password" autoComplete="new-password" required readOnly={submission.pending} hint={passwordHint} error={submission.fieldErrors.password} />
            <PasswordField label={labels.confirmPassword} name="confirmPassword" autoComplete="new-password" required readOnly={submission.pending} error={submission.fieldErrors.confirmPassword} showLabel={labels.showConfirmPassword} hideLabel={labels.hideConfirmPassword} />
            <Button type="submit" loading={submission.pending} fullWidth>{labels.signupSubmit}</Button>
            {submission.pending ? <Button type="button" variant="secondary" onClick={submission.cancel}>{labels.cancelRequest}</Button> : null}
          </form>
          <AuthAdditionalMethods>{additionalMethods}</AuthAdditionalMethods>
        </>
      )}
    </AuthLayout>
  );
}
