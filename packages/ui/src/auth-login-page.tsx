"use client";

import { AuthAdditionalMethods, AuthErrorSummary, AuthLayout, AuthSuccess } from "./auth-layout.js";
import { Button } from "./button.js";
import { TextField } from "./field.js";
import { MailIcon } from "./icons.js";
import { PasswordField } from "./form-controls.js";
import { emailIssue, formString, useAuthSubmission } from "./use-auth-submission.js";
import { defaultAuthLabels, type AuthFeedback } from "./auth-labels.js";
import { useComponentLabels } from "./localization.js";
import type { ReactNode } from "react";
import type { AuthSubmissionContext, AuthPageProps, AuthResult, LoginField, LoginValues } from "./auth-types.js";

export interface LoginPageProps extends AuthPageProps {
  onSubmit: (values: LoginValues, context: AuthSubmissionContext) => Promise<AuthResult<LoginField>>;
  forgotPasswordLink?: ReactNode;
}

export function LoginPage({ onSubmit, contextKey, forgotPasswordLink, brand, title, description, footer, successFooter, additionalMethods, contentAs = "main", headingAs = "h1", className, labels: overrides, dir }: LoginPageProps) {
  const labels = useComponentLabels("auth", defaultAuthLabels, overrides);
  const submission = useAuthSubmission<LoginValues, LoginField>({
    onSubmit,
    contextKey, labels,
    getValues(form) {
      const data = new FormData(form);
      return { email: formString(data, "email").trim(), password: formString(data, "password") };
    },
    validate(values) {
      const errors: Partial<Record<LoginField, AuthFeedback>> = {};
      const invalidEmail = emailIssue(values.email);
      if (invalidEmail) errors.email = invalidEmail;
      if (!values.password) errors.password = { kind: "builtin", key: "requiredLoginPassword" };
      return errors;
    },
    fieldOrder: ["email", "password"],
    successMessage: labels.loginSuccess,
  });

  return (
    <AuthLayout dir={dir} brand={brand} title={title === undefined ? labels.loginTitle : title} description={description === undefined && !submission.succeeded ? labels.loginDescription : description} footer={footer} contentAs={contentAs} headingAs={headingAs} className={className}>
      {submission.succeeded ? <AuthSuccess ref={submission.messageRef} message={submission.successMessage} footer={successFooter} /> : (
        <>
          <form ref={submission.formRef} className="pk-auth-form" aria-label={labels.loginForm} aria-busy={submission.pending || undefined} method="post" noValidate onSubmit={submission.handleSubmit}>
            {submission.error ? <AuthErrorSummary ref={submission.messageRef} message={submission.error} /> : null}
            <TextField label={labels.email} name="email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} required readOnly={submission.pending} error={submission.fieldErrors.email} startAdornment={<MailIcon />} />
            <PasswordField label={labels.password} name="password" autoComplete="current-password" required readOnly={submission.pending} error={submission.fieldErrors.password} />
            {forgotPasswordLink ? <div className="pk-auth-inline-navigation">{forgotPasswordLink}</div> : null}
            <Button type="submit" loading={submission.pending} fullWidth>{labels.loginSubmit}</Button>
            {submission.pending ? <Button type="button" variant="secondary" onClick={submission.cancel}>{labels.cancelRequest}</Button> : null}
          </form>
          <AuthAdditionalMethods>{additionalMethods}</AuthAdditionalMethods>
        </>
      )}
    </AuthLayout>
  );
}
