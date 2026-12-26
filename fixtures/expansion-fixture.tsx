"use client";

import { useRef, useState } from "react";
import { DropdownMenuItem, InlineEdit, OtpField, RangeSliderField, RepeatableFieldGroup, SliderField, SplitButton, Stack, TextField, ThemeBuilder, type InlineEditSnapshot } from "@evenkit/ui";
import { ProfileForm } from "./form-integration-fixture";
import { PackedTableExpansionFixture } from "./table-expansion-fixture";

interface Contact { id: string; name: string }

export function ExpansionFixture() {
  const [project, setProject] = useState<InlineEditSnapshot>({ value: "Packed project", revision: 1 });
  const [contacts, setContacts] = useState<readonly Contact[]>([{ id: "one", name: "Alex" }]);
  const [action, setAction] = useState("");
  const nextId = useRef(1);
  return <Stack role="region" aria-label="Packed expansion controls">
    <h2>Expansion package controls</h2>
    <InlineEdit label="Packed project name" contextKey="packed-project" value={project.value} revision={project.revision}
      onSave={(value, { signal }) => {
        signal.throwIfAborted();
        return { status: "saved", value, revision: Number(project.revision) + 1 };
      }} onCommit={setProject} />
    <RepeatableFieldGroup legend="Packed contacts" contextKey="packed-contacts" items={contacts}
      getItemId={item => item.id} createItem={() => ({ id: `contact-${nextId.current++}`, name: "" })}
      onItemsChange={setContacts} labels={{ add: "Add packed contact" }}
      renderRow={({ item, idPrefix }) => <TextField id={`${idPrefix}-name`} label="Packed contact name"
        name={`contacts[${item.id}]`} value={item.name} onChange={event => {
          const name = event.target.value;
          setContacts(current => current.map(contact => contact.id === item.id ? { ...contact, name } : contact));
        }} />} />
    <OtpField label="Packed verification code" name="verification" defaultValue="000042" required />
    <SliderField label="Packed quantity" name="quantity" defaultValue={4} min={0} max={10} />
    <RangeSliderField label="Packed range" names={["lower", "upper"]} defaultValue={[2, 8]} min={0} max={10} />
    <SplitButton menuLabel="Packed download options" onClick={() => setAction("Primary download selected.")}
      menu={<DropdownMenuItem onSelect={() => setAction("CSV download selected.")}>Packed CSV download</DropdownMenuItem>}>
      Packed download
    </SplitButton>
    <p role="status">{action}</p>
    <details><summary>Packed brand configuration</summary>
      <ThemeBuilder labels={{ title: "Packed brand editor" }} />
    </details>
    <details><summary>Packed form integration</summary><ProfileForm /></details>
    <PackedTableExpansionFixture />
  </Stack>;
}
