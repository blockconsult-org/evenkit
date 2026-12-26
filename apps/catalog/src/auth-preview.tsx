import { useEffect, useRef, useState } from "react";
import {
  Badge, Button, ButtonLink, Label, LayoutDashboardIcon,
  LocaleProvider, LoginPage, NewPasswordPage, PasswordField, PasswordResetPage, Select, SignupPage,
  type AuthResult, type AuthSubmissionContext
} from "@evenkit/ui";
import type { AuthPreviewKind } from "./auth-data";
import "./auth-preview.css";
import { authLocalizationMessages } from "./auth-localization-messages.js";

export type { AuthPreviewKind } from "./auth-data";

type PreviewField = "email" | "password" | "confirmPassword";
type PreviewResult = Extract<AuthResult<PreviewField>, { status: "error" }> | { status: "success"; message: string };
type Outcome = "success" | "failure" | "pending" | "rejected" | "expired";
type RecoveryState = "ready" | "expired" | "invalid";

const baseOutcomeOptions = [
  { value: "success", label: "Success" },
  { value: "failure", label: "Failure" },
  { value: "pending", label: "Pending" },
  { value: "rejected", label: "Rejected request" }
] as const;
const recoveryOptions = [
  { value: "ready", label: "Ready" },
  { value: "expired", label: "Expired" },
  { value: "invalid", label: "Invalid" }
] as const;

const cancelledResult: PreviewResult = { status: "error", error: { message: "The preview request was cancelled." } };
const navigation = {
  en: { passwordHint: "Use 12 or more characters.", forgot: "Forgot password?", needAccount: "Need an account?", signUp: "Sign up", haveAccount: "Have an account?", signIn: "Sign in", back: "Back to sign in", request: "Request another reset" },
  de: { passwordHint: "Verwenden Sie mindestens 12 Zeichen.", forgot: "Passwort vergessen?", needAccount: "Noch kein Konto?", signUp: "Registrieren", haveAccount: "Schon ein Konto?", signIn: "Anmelden", back: "Zurück zur Anmeldung", request: "Neuen Link anfordern" },
  ar: { passwordHint: "استخدم 12 حرفًا على الأقل.", forgot: "هل نسيت كلمة المرور؟", needAccount: "ليس لديك حساب؟", signUp: "إنشاء حساب", haveAccount: "لديك حساب؟", signIn: "تسجيل الدخول", back: "العودة إلى تسجيل الدخول", request: "طلب رابط جديد" },
};

function validatePreviewPassword(password: string) {
  return Array.from(password).length >= 12 ? undefined : "Use at least 12 characters for this preview.";
}

function successResult(kind: AuthPreviewKind): PreviewResult {
  switch (kind) {
    case "login": return { status: "success", message: "Sign-in preview completed. No session was created." };
    case "signup": return { status: "success", message: "Signup preview completed. Your application would handle verification. No account was created." };
    case "password-reset": return { status: "success", message: "Reset request preview completed. No email was sent." };
    case "new-password": return { status: "success", message: "Password update preview completed. No password was changed." };
  }
}

function failureResult(kind: AuthPreviewKind): PreviewResult {
  const fieldErrors: Partial<Record<PreviewField, string>> = kind === "new-password"
    ? { password: "Choose a different password for this failure preview." }
    : { email: "Use another email address for this failure preview." };
  return {
    status: "error",
    error: { message: "The preview request was declined. Choose Success and submit again.", fieldErrors }
  };
}

function PreviewSession({ kind, language, onRestart }: { kind: AuthPreviewKind; language: keyof typeof navigation; onRestart: () => void }) {
  const links = navigation[language];
  const outcomeOptions = kind === "new-password"
    ? [...baseOutcomeOptions, { value: "expired", label: "Expired link" } as const]
    : baseOutcomeOptions;
  const [outcome, setOutcome] = useState<Outcome>("success");
  const [recoveryState, setRecoveryState] = useState<RecoveryState>("ready");
  const [requests, setRequests] = useState(0);
  const [held, setHeld] = useState(false);
  const [blankFeedback, setBlankFeedback] = useState(false);
  const pending = useRef<{ resolve: (result: PreviewResult) => void } | null>(null);

  useEffect(() => () => {
    const request = pending.current;
    pending.current = null;
    // Settle this demo's promise when its form is restarted or leaves the catalog.
    // The page's unmount guard ignores the result; no credential values are retained.
    request?.resolve(cancelledResult);
  }, []);

  async function submit(_values: unknown, { signal }: AuthSubmissionContext): Promise<PreviewResult> {
    setRequests((count) => count + 1);
    if (outcome === "rejected") {
      throw new Error("DEMO_AUTH_TRANSPORT_FAILURE: internal status 503; preview-only diagnostic.");
    }
    if (kind === "new-password" && outcome === "expired") {
      setRecoveryState("expired");
      return { status: "error", error: { message: "The preview recovery link expired. Request another reset to continue." } };
    }
    if (outcome === "failure") return failureResult(kind);
    if (outcome === "pending") {
      // A second callback invocation remains visible in the counter. Settle any
      // superseded request as well, so the preview cannot leave an orphan promise.
      pending.current?.resolve(cancelledResult);
      setHeld(true);
      return new Promise<PreviewResult>((resolve) => {
        function settle(result: PreviewResult) {
          signal.removeEventListener("abort", abort);
          if (pending.current?.resolve === settle) {
            pending.current = null;
            setHeld(false);
          }
          resolve(result);
        }
        function abort() { settle(cancelledResult); }
        pending.current = { resolve: settle };
        if (signal.aborted) abort();
        else signal.addEventListener("abort", abort, { once: true });
      });
    }
    return successResult(kind);
  }

  function complete() {
    const request = pending.current;
    pending.current = null;
    setHeld(false);
    request?.resolve(successResult(kind));
  }

  const common = {
    brand: <span className="catalog-auth-brand"><LayoutDashboardIcon /><strong>Evenkit</strong><Badge>Demo</Badge></span>,
    contentAs: "section" as const,
    headingAs: "h2" as const,
    onSubmit: submit,
    ...(blankFeedback ? { labels: { requiredEmail: "", requestFailed: "" } } : {}),
  };

  return (
    <div className="catalog-auth-demo">
      <p className="catalog-auth-help">Use fictional details. This preview runs locally.</p>
      <div className="catalog-auth-stage" lang={language}>
        {kind === "login" && <LoginPage {...common} forgotPasswordLink={<ButtonLink href="#password-reset" variant="link">{links.forgot}</ButtonLink>} footer={<span>{links.needAccount} <a href="#signup">{links.signUp}</a></span>} />}
        {kind === "signup" && <SignupPage {...common} validatePassword={validatePreviewPassword} passwordHint={links.passwordHint} footer={<span>{links.haveAccount} <a href="#login">{links.signIn}</a></span>} />}
        {kind === "password-reset" && <PasswordResetPage {...common} footer={<a href="#login">{links.back}</a>} />}
        {kind === "new-password" && <NewPasswordPage {...common} recoveryState={recoveryState} validatePassword={validatePreviewPassword} passwordHint={links.passwordHint} requestResetLink={<ButtonLink href="#password-reset" variant="outline">{links.request}</ButtonLink>} footer={<a href="#login">{links.back}</a>} />}
      </div>
      <div className="catalog-auth-controls">
        <div className="catalog-auth-control">
          <Label htmlFor={`${kind}-outcome`}>Submission outcome</Label>
          <Select id={`${kind}-outcome`} options={outcomeOptions} value={outcome} disabled={held} onValueChange={(value) => { const next = outcomeOptions.find((option) => option.value === value); if (next) setOutcome(next.value); }} aria-describedby={`${kind}-outcome-help`} />
        </div>
        {kind === "new-password" && <div className="catalog-auth-control">
          <Label htmlFor="recovery-link-state">Recovery link state</Label>
          <Select id="recovery-link-state" options={recoveryOptions} value={recoveryState} disabled={held} onValueChange={(value) => { const next = recoveryOptions.find((option) => option.value === value); if (next) setRecoveryState(next.value); }} />
        </div>}
        <Button variant="outline" onClick={onRestart}>Restart preview</Button>
        <Button variant="ghost" aria-pressed={blankFeedback} onClick={() => setBlankFeedback(value => !value)}>{blankFeedback ? "Use default feedback" : "Use blank feedback overrides"}</Button>
      </div>
      <p className="catalog-auth-help" id={`${kind}-outcome-help`}>Pending holds the local request until you complete it. Rejected request checks the page's error handling.</p>
      <div className="catalog-auth-request-state">
        <p role="status">Preview requests: {requests}</p>
        {held && <Button variant="secondary" onClick={complete}>Complete preview request</Button>}
      </div>
      {kind === "login" && <details className="catalog-auth-field-example">
        <summary>Reusable password field</summary>
        <div role="group" aria-label="Reusable password field">
          <PasswordField label="Beispielpasswort" showLabel="Passwort anzeigen" hideLabel="Passwort verbergen" hint="Standalone control with explicit German labels." />
        </div>
      </details>}
    </div>
  );
}

export function AuthPreview({ kind }: { kind: AuthPreviewKind }) {
  const [run, setRun] = useState(0);
  const [language, setLanguage] = useState<"en" | "de" | "ar">("en");
  return <div className="catalog-auth-demo">
    <div className="catalog-auth-controls" role="group" aria-label="Authentication language">
      {(["en", "de", "ar"] as const).map(value => <Button key={value} lang={value} variant="outline" aria-pressed={language === value} onClick={() => setLanguage(value)}>{value === "en" ? "English" : value === "de" ? "Deutsch" : "العربية"}</Button>)}
    </div>
    <LocaleProvider locale={language === "de" ? "de-DE" : language === "ar" ? "ar" : "en-US"} dir={language === "ar" ? "rtl" : "ltr"} messages={authLocalizationMessages[language]}>
      <PreviewSession key={`${kind}-${run}`} kind={kind} language={language} onRestart={() => setRun((value) => value + 1)} />
    </LocaleProvider>
  </div>;
}
