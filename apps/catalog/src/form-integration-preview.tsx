import { useState } from "react";
import { Button, SelectField, Stack } from "@evenkit/ui";
import { ProfileForm, saveDemoProfile, type ProfileValues } from "./form-integration-example.js";
import "./forms-preview.css";

export function FormIntegrationPreview() {
  const [outcome, setOutcome] = useState("success");
  const [held, setHeld] = useState<{ finish: () => void } | null>(null);
  async function save(values: ProfileValues, signal: AbortSignal) {
    if (outcome === "held") return new Promise(resolve => {
      // Ignore signal to exercise the form's stale-response guard.
      setHeld({ finish: () => { setHeld(null); resolve({ status: "saved", values }); } });
    });
    const result = await saveDemoProfile(values, signal);
    if (outcome === "failure") throw new Error("Demo transport unavailable.");
    if (outcome === "invalid") return { status: "invalid", message: "That name is already in use. Choose another name." };
    if (outcome === "malformed") return { status: "saved", values: { ...values, contacts: [values.contacts[0], values.contacts[0]] } };
    return result;
  }
  return <Stack gap="6" className="forms-preview">
    <header className="forms-preview-header"><h3>Profile settings</h3><p>Choose your role and up to four addresses for project updates.</p></header>
    <ProfileForm onSave={save} />
    <section className="forms-preview-secondary forms-preview-stack" aria-label="Profile save scenarios">
      <SelectField label="Form save outcome" value={outcome} onValueChange={setOutcome} options={[
        { value: "success", label: "Save successfully" }, { value: "failure", label: "Connection failure" },
        { value: "invalid", label: "Server field error" },
        { value: "malformed", label: "Malformed server response" },
        { value: "held", label: "Hold response" },
      ]} />
      {held ? <Button variant="outline" onClick={held.finish}>Finish held save</Button> : null}
    </section>
  </Stack>;
}
