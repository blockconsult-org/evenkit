import type { ReactNode } from "react";

/** Resolve only after the application has accepted the submission. Reject to allow retry. */
export type WebsiteSubmitHandler<Values> = (values: Values, context: { signal: AbortSignal }) => Promise<void>;

/** The application supplies its own consent wording and decides whether it is required. */
export interface WebsiteConsent {
  label: ReactNode;
  hint?: ReactNode;
  required: boolean;
  errorMessage: string;
}

export interface WebsiteFormMessages {
  email: string;
  required: string;
  optional: string;
  invalidEmail: string;
  errorSummary: string;
  submit: string;
  pending: string;
  sentHeading: string;
  sent: string;
  failureHeading: string;
  failure: string;
  retry: string;
  startAgain: string;
}

/** Additive interface labels; the existing message type remains source-compatible. */
export interface WebsiteFormLabels extends WebsiteFormMessages {
  invalidConsent: string;
}

/** New labels win over legacy messages; omitted keys preserve earlier overrides. */
export function websiteFormOverrides<Labels extends object>(messages?: Partial<Labels>, labels?: Partial<Labels>): Partial<Labels> {
  const result: Partial<Labels> = { ...messages };
  for (const key in labels) if (labels[key] !== undefined) result[key] = labels[key];
  return result;
}

/** Empty translated diagnostics must not hide a field's invalid state. */
export function websiteFormDiagnostic(message: string | undefined, fallback: string): string {
  return message?.trim() ? message : fallback;
}
