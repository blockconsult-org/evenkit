import type { CatalogEntry } from "./catalog-types.js";

export const repeatableFieldsEntry: CatalogEntry = {
  id: "repeatable-fields", name: "Repeatable fields", group: "Controls", inventoryIds: ["C14"],
  description: "Add and remove related fields while keeping row identity, validation, and keyboard focus intact.",
  tags: ["form", "repeatable", "contacts", "array", "add", "remove", "rows", "C14"],
  source: "Original kit composition · controlled rows and native form fields",
  sourceUrl: "https://developer.mozilla.org/en-US/docs/Web/HTML/Element/fieldset",
  usage: `"use client";

import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { useRef, useState } from "react";
import { Button, RepeatableFieldGroup, TextField } from "@evenkit/ui";

interface Contact { id: string; name: string; email: string }

export function ProjectContacts() {
  const nextId = useRef(2);
  const [contacts, setContacts] = useState<readonly Contact[]>([
    { id: "contact-1", name: "Alex Morgan", email: "alex@example.com" },
  ]);
  const [result, setResult] = useState("");
  function edit(id: string, patch: Partial<Contact>) {
    setContacts(current => current.map(contact => contact.id === id ? { ...contact, ...patch } : contact));
  }
  return <form onSubmit={event => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setResult(contacts.map(contact => String(values.get("contacts[" + contact.id + "][name]"))).join(", "));
  }}>
    <RepeatableFieldGroup contextKey="project-contacts" legend="Project contacts"
      description="Add up to four people who should receive project updates."
      items={contacts} getItemId={contact => contact.id}
      createItem={() => ({ id: "contact-" + nextId.current++, name: "", email: "" })}
      onItemsChange={next => setContacts(next)} minItems={1} maxItems={4}
      labels={{ add: "Add contact", row: index => "Contact " + (index + 1) }}
      renderRow={({ item, idPrefix, disabled, readOnly }) => <>
        <TextField id={idPrefix + "-name"} label="Name" name={"contacts[" + item.id + "][name]"}
          required value={item.name} disabled={disabled} readOnly={readOnly}
          onChange={event => edit(item.id, { name: event.target.value })} />
        <TextField id={idPrefix + "-email"} label="Email" type="email" name={"contacts[" + item.id + "][email]"}
          required value={item.email} disabled={disabled} readOnly={readOnly}
          onChange={event => edit(item.id, { email: event.target.value })} />
      </>} />
    <Button type="submit">Review contacts</Button>
    <p role="status">{result}</p>
  </form>;
}

// Use persistent row IDs supplied by your application. Change contextKey when
// switching records. Async onItemsChange callbacks receive an AbortSignal;
// commit controlled items before resolving, or return false to reject a change.
`,
};
