"use client";

import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { useEffect, useId, useRef, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ActionMessage, Button, Checkbox, FormActions, FormErrorSummary, RepeatableFieldGroup, SelectField, Stack, TextField } from "@evenkit/ui";

export const profileSchema = z.object({
  displayName: z.string().trim().min(2, "Enter at least two characters.").max(80),
  role: z.enum(["designer", "engineer", "manager"]),
  updates: z.boolean(),
  contacts: z.array(z.object({
    contactId: z.string().refine(value => value.trim().length > 0, "Contact IDs must not be blank."),
    email: z.email("Enter a valid email address."),
  })).min(1).max(4).refine(contacts => new Set(contacts.map(contact => contact.contactId)).size === contacts.length,
    "Contact IDs must be unique."),
});
export type ProfileValues = z.infer<typeof profileSchema>;
const saveResultSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("saved"), values: profileSchema }),
  z.object({ status: z.literal("invalid"), message: z.string().min(1) }),
]);
export interface ProfileFormProps {
  initialValue?: ProfileValues;
  /** Authenticate and validate again on your server. Pass signal to fetch. */
  onSave?: (values: ProfileValues, signal: AbortSignal) => Promise<unknown>;
}
const initialProfile: ProfileValues = {
  displayName: "Alex Morgan", role: "designer", updates: true,
  contacts: [{ contactId: "primary", email: "alex@example.com" }],
};

/** Demo transport. Replace with your application's authenticated endpoint. */
export async function saveDemoProfile(values: ProfileValues, signal: AbortSignal): Promise<unknown> {
  await new Promise<void>((resolve, reject) => {
    if (signal.aborted) { reject(signal.reason); return; }
    const abort = () => { clearTimeout(timer); reject(signal.reason); };
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, 500);
    signal.addEventListener("abort", abort, { once: true });
  });
  return { status: "saved", values: profileSchema.parse(values) };
}

/** Ignore a transport that completes after cancellation, even if it ignores signal. */
function abortable<T>(pending: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    pending.then(value => { signal.removeEventListener("abort", abort); if (!signal.aborted) resolve(value); }, error => {
      signal.removeEventListener("abort", abort); if (!signal.aborted) reject(error);
    });
    if (signal.aborted) abort();
  });
}

/** Key this form by record ID when switching records; initialValue is a mount baseline. */
export function ProfileForm({ initialValue = initialProfile, onSave = saveDemoProfile }: ProfileFormProps) {
  const prefix = useId();
  const emailId = (contactId: string) => `${prefix}-${encodeURIComponent(contactId)}-email`;
  const active = useRef<AbortController | null>(null);
  const submitting = useRef(false);
  const sequence = useRef(0);
  const mounted = useRef(true);
  const formElement = useRef<HTMLFormElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);
  const [notice, setNotice] = useState("");
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema), defaultValues: initialValue,
    mode: "onTouched", reValidateMode: "onChange", shouldFocusError: true,
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "contacts" });
  const { errors, isDirty, isSubmitting, touchedFields } = form.formState;
  const summary = [
    ...(errors.displayName?.message ? [{ fieldId: `${prefix}-name`, message: errors.displayName.message }] : []),
    ...fields.flatMap((field, index) => {
      const message = errors.contacts?.[index]?.email?.message;
      return message ? [{ fieldId: emailId(field.contactId), message: `Contact ${index + 1} — ${message}` }] : [];
    }),
  ];
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; active.current?.abort(); active.current = null; };
  }, []);

  async function submit(values: ProfileValues) {
    if (active.current) return;
    const controller = new AbortController();
    const attempt = sequence.current;
    active.current = controller;
    setNotice("");
    form.clearErrors("root");
    try {
      const result = saveResultSchema.parse(await abortable(onSave(values, controller.signal), controller.signal));
      if (!mounted.current || active.current !== controller || controller.signal.aborted) return;
      if (result.status === "invalid") {
        form.setError("displayName", { type: "server", message: result.message });
        requestAnimationFrame(() => {
          const element = formElement.current;
          if (mounted.current && sequence.current === attempt && element?.contains(element.ownerDocument.activeElement)) form.setFocus("displayName");
        });
        return;
      }
      // The accepted server snapshot becomes the next reset/dirty baseline.
      form.reset(result.values);
      setNotice(`Saved ${result.values.displayName} with ${result.values.contacts.length} contact${result.values.contacts.length === 1 ? "" : "s"}.`);
    } catch {
      if (!mounted.current || active.current !== controller) return;
      if (controller.signal.aborted) setNotice("Save cancelled. Your changes are still here.");
      else form.setError("root.server", { type: "server", message: "The profile could not be saved. Your changes are still here. Try again." });
    } finally {
      if (active.current === controller) active.current = null;
    }
  }

  return <form ref={formElement} aria-label="Profile integration" noValidate onSubmit={event => {
    event.preventDefault();
    // Guard before RHF enters validation so reentrant submissions cannot clear its pending state.
    if (submitting.current) return;
    submitting.current = true; sequence.current += 1; setNotice("");
    void form.handleSubmit(submit)(event).catch(() => {
      if (mounted.current) form.setError("root.server", { message: "The profile could not be checked. Try again." });
    }).finally(() => { submitting.current = false; });
  }} onReset={event => {
    event.preventDefault();
    if (submitting.current) return;
    sequence.current += 1;
    // Pass values so RHF does not dispatch another native reset event.
    form.reset(form.formState.defaultValues ?? initialValue);
    setNotice("Changes reset to the last saved profile.");
  }}>
    <Stack>
      <FormErrorSummary errors={summary} />
      {errors.root?.server?.message ? <ActionMessage tone="error">{errors.root.server.message}</ActionMessage> : null}
      <TextField {...form.register("displayName")} id={`${prefix}-name`} label="Display name" required readOnly={isSubmitting}
        error={errors.displayName?.message} hint={touchedFields.displayName && !errors.displayName ? "Name checked." : "Shown to other workspace members."} />
      <Controller name="role" control={form.control} render={({ field, fieldState }) => <SelectField
        ref={field.ref} name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur}
        label="Role" disabled={isSubmitting} error={fieldState.error?.message} options={[
          { value: "designer", label: "Designer" }, { value: "engineer", label: "Engineer" }, { value: "manager", label: "Manager" },
        ]} />} />
      <Controller name="updates" control={form.control} render={({ field }) => <Checkbox
        ref={field.ref} name={field.name} checked={field.value} onCheckedChange={checked => field.onChange(checked === true)} onBlur={field.onBlur}
        label="Receive project updates" disabled={isSubmitting} />} />
      <RepeatableFieldGroup<ProfileValues["contacts"][number]> contextKey="profile-contacts" legend="Contact emails" items={fields}
        getItemId={item => item.contactId} createItem={() => ({ contactId: crypto.randomUUID(), email: "" })}
        minItems={1} maxItems={4} readOnly={isSubmitting}
        labels={{ add: "Add email", row: index => `Contact ${index + 1}` }}
        onItemsChange={(next, change) => {
          if (change.type === "add") { const item = next.find(row => row.contactId === change.id); if (item) append({ contactId: item.contactId, email: item.email }, { shouldFocus: false }); }
          else { const index = fields.findIndex(row => row.contactId === change.id); if (index < 0) return false; remove(index); }
        }}
        renderRow={({ item, index, disabled, readOnly }) => <TextField {...form.register(`contacts.${index}.email`)}
          id={emailId(item.contactId)} label={`Contact ${index + 1} email`} type="email" required
          disabled={disabled} readOnly={readOnly} error={errors.contacts?.[index]?.email?.message} />} />
      <FormActions dirty={isDirty && !isSubmitting} dirtyMessage="Unsaved changes">
        <Button ref={saveButton} type="submit" aria-disabled={isSubmitting || undefined} aria-busy={isSubmitting || undefined}
          onClick={event => { if (active.current) event.preventDefault(); }}>{isSubmitting ? "Saving profile…" : "Save profile"}</Button>
        {isSubmitting ? <Button key="cancel" variant="outline" onClick={event => { event.preventDefault(); active.current?.abort(); saveButton.current?.focus(); }}>Cancel save</Button>
          : <Button key="reset" type="reset" variant="outline">Reset changes</Button>}
        {!isDirty && !isSubmitting ? <span>No unsaved changes</span> : null}
      </FormActions>
      <p role="status">{notice}</p>
    </Stack>
  </form>;
}
