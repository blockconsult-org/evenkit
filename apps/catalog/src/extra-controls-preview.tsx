import { useState, type SyntheticEvent } from "react";
import { Button, Checkbox, DropdownMenuItem, DropdownMenuSeparator, OtpField, SplitButton, TextField } from "@evenkit/ui";
import "./forms-preview.css";

function OtpExample() {
  const [submitted, setSubmitted] = useState("");
  const [preventReset, setPreventReset] = useState(false);
  const [code, setCode] = useState("Ab12Cd");
  const [recovery, setRecovery] = useState("");
  function focusInvalidCode(event: SyntheticEvent<HTMLFormElement>) {
    // Let the field show its inline error without a second browser popup.
    if (event.target instanceof HTMLInputElement) {
      event.preventDefault();
      event.target.focus();
    }
  }
  return <div className="forms-preview forms-preview-stack">
    <section aria-label="Verification code example" className="forms-preview-stack">
      <header className="forms-preview-header"><h3>Email verification</h3><p>Use a sample code. You can paste it with spaces or dashes.</p></header>
      <form className="forms-preview-stack" onInvalid={focusInvalidCode} onSubmit={event => {
        event.preventDefault(); setSubmitted(`Sample code accepted: ${new FormData(event.currentTarget).get("code")}.`);
      }} onReset={event => { if (preventReset) event.preventDefault(); else setSubmitted(""); }}>
        <OtpField label="Verification code" name="code" defaultValue="012345" required hint="Use all six digits, including any leading zeroes." onValueChange={() => setSubmitted("")} />
        <div className="forms-preview-actions"><Button type="submit">Verify code</Button><Button type="reset" variant="outline">Reset code</Button></div>
        <Checkbox label="Keep the code when resetting" checked={preventReset} onCheckedChange={checked => setPreventReset(checked === true)} />
        <p role="status" className="forms-preview-note">{submitted || "This preview does not contact a verification service."}</p>
      </form>
    </section>
    <section aria-label="Recovery code example" className="forms-preview-stack forms-preview-secondary" dir="rtl">
      <header className="forms-preview-header"><h3>Recovery code</h3><p><bdi>Letters and numbers retain their order in a right-to-left layout.</bdi></p></header>
      <form className="forms-preview-stack" onInvalid={focusInvalidCode} onSubmit={event => {
        event.preventDefault(); setRecovery(`Recovery code: ${new FormData(event.currentTarget).get("recoveryCode")}.`);
      }} onReset={() => { setCode("Ab12Cd"); setRecovery(""); }}>
        <OtpField label="Recovery code" name="recoveryCode" codeType="alphanumeric" value={code} onValueChange={next => { setCode(next); setRecovery(""); }} required />
        <div className="forms-preview-actions"><Button type="submit">Use recovery code</Button><Button type="reset" variant="outline">Reset recovery code</Button></div>
        <p role="status" className="forms-preview-note">{recovery}</p>
      </form>
    </section>
    <section aria-label="Code field states" className="forms-preview-stack forms-preview-secondary">
      <OtpField label="Account PIN" length={4} groupSize={2} defaultValue="0042" autoComplete="off" hint="A four-digit code with leading zeroes." />
      <OtpField label="Read-only code" value="654321" readOnly hint="Select and copy this code." />
      <OtpField label="Unavailable code" defaultValue="" disabled hint="Request a new code to continue." />
    </section>
  </div>;
}

function SplitExample() {
  const [pending, setPending] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [status, setStatus] = useState("Ready to send the sample project.");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [includeFiles, setIncludeFiles] = useState(true);
  const [rtlStatus, setRtlStatus] = useState("");
  const [controlledOpen, setControlledOpen] = useState(false);
  const [keepOpen, setKeepOpen] = useState(false);
  const [controlledActions, setControlledActions] = useState(0);
  return <div className="forms-preview forms-preview-stack">
    <section aria-label="Send project example" className="forms-preview-stack">
      <header className="forms-preview-header"><h3>Send a project update</h3><p>Send now, save a draft, or choose a delivery time.</p></header>
      <form className="forms-preview-stack" onSubmit={event => {
        event.preventDefault();
        if (pending || disabled) return;
        const values = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
        setAttempts(count => count + 1); setPending(true);
        setStatus(`Preparing ${values.get("project")} (${values.get("action")}).`);
      }}>
        <TextField label="Project name" name="project" defaultValue="Customer research" required />
        <SplitButton type="submit" name="action" value="send" menuLabel="More delivery options" groupLabel="Delivery actions"
          loading={pending} disabled={disabled} menu={<>
            <DropdownMenuItem onSelect={() => setStatus("Draft saved in this preview.")}>Save draft</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => { setAttempts(count => count + 1); setPending(true); setStatus("Preparing scheduled delivery."); }}>Schedule delivery</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled>Publish when approved</DropdownMenuItem>
          </>}>Send update</SplitButton>
      </form>
      <p role="status" className="forms-preview-note">{status}</p>
      <div className="forms-preview-stack forms-preview-secondary">
        <header className="forms-preview-header">
          <h4>Simulate delivery</h4>
          <p>Send attempts: <span aria-label="Send attempts">{attempts}</span></p>
        </header>
        <div className="forms-preview-actions">
          <Button variant="outline" disabled={!pending} onClick={() => { setPending(false); setStatus("Sample update sent."); }}>Complete send</Button>
          <Button variant="outline" disabled={!pending} onClick={() => { setPending(false); setStatus("The sample update could not be sent. Try again."); }}>Fail send</Button>
          <Button variant="ghost" onClick={() => setDisabled(current => !current)}>{disabled ? "Enable delivery actions" : "Disable delivery actions"}</Button>
        </div>
      </div>
    </section>
    <section aria-label="Long label and RTL example" className="forms-preview-stack forms-preview-secondary" dir="rtl">
      <SplitButton variant="outline" fullWidth dir="rtl" groupLabel="Archive actions" menuLabel="More archive actions"
        onClick={() => setRtlStatus(includeFiles ? "Project and documents archived." : "Project archived. Documents kept in the workspace.")}
        menu={<DropdownMenuItem onSelect={() => setSettingsOpen(value => !value)}>{settingsOpen ? "Close archive settings" : "Archive settings"}</DropdownMenuItem>}>
        {includeFiles ? "Archive the completed project and its supporting documents" : "Archive the completed project"}
      </SplitButton>
      {settingsOpen && <Checkbox label="Include supporting documents" checked={includeFiles} onCheckedChange={next => { setIncludeFiles(next === true); setRtlStatus(""); }} />}
      <p role="status" className="forms-preview-note">{rtlStatus}</p>
    </section>
    <section aria-label="Controlled menu example" className="forms-preview-stack forms-preview-secondary">
      <header className="forms-preview-header"><h3>Controlled menu</h3><p>Try an application-owned menu. Disabling its fieldset also blocks the menu actions.</p></header>
      <Checkbox label="Keep the menu open when dismissal is requested" checked={keepOpen} onCheckedChange={next => setKeepOpen(next === true)} />
      <fieldset className="pk-fieldset"><legend className="pk-fieldset-legend">Project actions</legend>
        <SplitButton menuLabel="More controlled actions" groupLabel="Controlled actions" open={controlledOpen}
          onOpenChange={next => { if (next || !keepOpen) setControlledOpen(next); }}
          onClick={() => setControlledActions(count => count + 1)} menu={<>
            <DropdownMenuItem onSelect={() => setControlledActions(count => count + 1)}>Run controlled action</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setControlledOpen(false)}>Close controlled menu</DropdownMenuItem>
          </>}>Run action</SplitButton>
      </fieldset>
      <p className="forms-preview-note">Actions run: <span aria-label="Controlled action count">{controlledActions}</span></p>
    </section>
  </div>;
}

export function ExtraControlsPreview({ id }: { id: string }) {
  return id === "otp-field" ? <OtpExample /> : id === "split-button" ? <SplitExample /> : null;
}
