import { useRef, useState, type FormEvent } from "react";
import { Button, RepeatableFieldGroup, SelectField, TextField, type RepeatableFieldChange } from "@evenkit/ui";
import "./forms-preview.css";

interface Contact { id: string; name: string; email: string }
const initialContacts: readonly Contact[] = [
  { id: "contact-1", name: "Alex Morgan", email: "alex@example.com" },
  { id: "contact-2", name: "Sam Rivera", email: "sam@example.com" },
];

function waitForChange(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const abort = () => { clearTimeout(timer); reject(new DOMException("Cancelled", "AbortError")); };
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, 900);
    if (signal.aborted) abort();
    else signal.addEventListener("abort", abort, { once: true });
  });
}

export function RepeatableFieldsPreview() {
  const nextId = useRef(3);
  const form = useRef<HTMLFormElement>(null);
  const [contacts, setContacts] = useState(initialContacts);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [behavior, setBehavior] = useState("immediate");
  const [disabled, setDisabled] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [preventReset, setPreventReset] = useState(false);
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState("");
  const [note, setNote] = useState("");

  function edit(id: string, patch: Partial<Pick<Contact, "name" | "email">>) {
    setContacts(current => current.map(contact => contact.id === id ? { ...contact, ...patch } : contact));
    setErrors(current => { const next = { ...current }; delete next[id]; return next; });
    setSubmitted("");
  }

  async function change(next: readonly Contact[], { signal }: RepeatableFieldChange) {
    setPending(true); setSubmitted("");
    try {
      if (behavior === "delayed") await waitForChange(signal);
      if (signal.aborted || behavior === "reject") return false as const;
      setContacts(next);
      setErrors({});
    } catch { return false as const; }
    finally { setPending(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = Object.fromEntries(contacts.flatMap(contact => {
      const email = event.currentTarget.elements.namedItem(`contacts[${contact.id}][email]`);
      return !contact.name.trim() || !(email instanceof HTMLInputElement) || !email.validity.valid
        ? [[contact.id, "Add a name and valid email for this contact."]] : [];
    }));
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setSubmitted("");
      const first = contacts.find(contact => nextErrors[contact.id]);
      if (first) form.current?.querySelector<HTMLInputElement>(`input[name="contacts[${first.id}][${first.name.trim() ? "email" : "name"}]"]`)?.focus();
      return;
    }
    const values = new FormData(event.currentTarget);
    setSubmitted(`${contacts.length} ${contacts.length === 1 ? "contact" : "contacts"} ready: ${contacts.map(contact => values.get(`contacts[${contact.id}][name]`)).join(", ")}.`);
  }

  return <div className="forms-preview forms-preview-stack">
    <form ref={form} aria-label="Project contacts" className="forms-preview-stack" noValidate onSubmit={submit} onReset={event => {
      if (preventReset) { event.preventDefault(); return; }
      setContacts(initialContacts); setErrors({}); setSubmitted(""); setNote("");
    }}>
      <RepeatableFieldGroup contextKey="project-contacts" legend="Project contacts" description="Choose who receives project updates. Add up to four contacts."
        items={contacts} getItemId={contact => contact.id} createItem={() => ({ id: `contact-${nextId.current++}`, name: "", email: "" })}
        onItemsChange={change} minItems={1} maxItems={4} disabled={disabled} readOnly={readOnly}
        labels={{ add: "Add contact", row: index => `Contact ${index + 1}`, limit: maximum => `All ${maximum} contact slots are in use.`, failed: "The contact list could not be updated. Try again." }}
        getRowError={contact => errors[contact.id]}
        renderRow={({ item, idPrefix, errorId, disabled: rowDisabled, readOnly: rowReadOnly }) => <>
          <TextField id={`${idPrefix}-name`} label="Name" name={`contacts[${item.id}][name]`} autoComplete="off" required value={item.name} disabled={rowDisabled} readOnly={rowReadOnly} aria-invalid={Boolean(errors[item.id])} aria-describedby={errorId}
            onChange={event => edit(item.id, { name: event.target.value })} />
          <TextField id={`${idPrefix}-email`} label="Email" name={`contacts[${item.id}][email]`} type="email" autoComplete="off" required value={item.email} disabled={rowDisabled} readOnly={rowReadOnly} aria-invalid={Boolean(errors[item.id])} aria-describedby={errorId}
            onChange={event => edit(item.id, { email: event.target.value })} />
        </>} />
      <TextField label="Project note" name="note" value={note} onChange={event => setNote(event.target.value)} hint="Optional context for the people on this list." />
      <div className="forms-preview-actions"><Button type="submit" disabled={pending || disabled}>Review contacts</Button><Button type="reset" variant="ghost">Reset contacts</Button></div>
      <p className="forms-preview-note" role="status">{submitted}</p>
    </form>
    <section className="forms-preview-stack forms-preview-secondary" aria-label="Repeatable field examples">
      <header className="forms-preview-header"><h4>Contact list updates</h4><p>Delay or reject a change, then add or remove a contact.</p></header>
      <SelectField label="Update behavior" value={behavior} onValueChange={setBehavior} disabled={pending} options={[
        { value: "immediate", label: "Apply changes" }, { value: "delayed", label: "Delay changes" }, { value: "reject", label: "Reject changes" },
      ]} />
      <div className="forms-preview-actions">
        <Button variant="outline" disabled={pending} onClick={() => setDisabled(value => !value)}>{disabled ? "Enable contacts" : "Disable contacts"}</Button>
        <Button variant="outline" disabled={pending} onClick={() => setReadOnly(value => !value)}>{readOnly ? "Edit contacts" : "Make contacts read-only"}</Button>
        <Button variant="ghost" onClick={() => setContacts(current => [...current].reverse())}>Reverse contact order</Button>
        <Button variant="ghost" aria-pressed={preventReset} onClick={() => setPreventReset(current => !current)}>{preventReset ? "Allow contact reset" : "Prevent contact reset"}</Button>
      </div>
    </section>
  </div>;
}
