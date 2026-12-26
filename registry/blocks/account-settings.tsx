"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { themeNames } from "@evenkit/tokens";
import { AppearancePreferences, Avatar, Button, FormSection, LocaleDirectionProvider, SaveStatus, TextField, useComponentLabels, useLocaleDirection, type AppearancePreferencesProps, type AppearanceValue } from "@evenkit/ui";

export const defaultProfileSettingsLabels = {
  label: "Profile settings", heading: "Your profile", description: "Update the name and email shown on your account.", name: "Full name", email: "Email address",
  invalidName: "Enter your name.", invalidEmail: "Enter a valid email address.", cancelled: "Save cancelled. Your changes are still here.", mismatch: "The saved profile did not match this account.",
  saved: "Profile saved.", failed: "Your profile could not be saved.", saving: "Saving profile…", dirty: "Unsaved changes", clean: "No unsaved changes", retry: "Retry save", save: "Save profile", reset: "Reset changes", cancel: "Cancel save",
};
export type ProfileSettingsLabels = typeof defaultProfileSettingsLabels;
export const defaultAppearanceSettingsLabels = {
  heading: "Appearance", description: "Choose colors, spacing and formatting for your workspace.",
  unavailable: "Preferences are available for this visit. Browser storage is unavailable.", saved: "Preferences saved on this device.", changed: "Preferences changed for this visit. Browser storage is unavailable.",
  system: "System mode follows your device's light or dark setting.",
};
export type AppearanceSettingsLabels = typeof defaultAppearanceSettingsLabels;
declare module "@evenkit/ui" {
  interface KitMessageCatalog { profileSettingsBlock: ProfileSettingsLabels; appearanceSettingsBlock: AppearanceSettingsLabels }
}

export interface ProfileValue { id: string; name: string; email: string }
export interface ProfileSettingsProps {
  profile: ProfileValue;
  onSave: (draft: ProfileValue, context: { signal: AbortSignal }) => Promise<ProfileValue>;
  onSaved?: (profile: ProfileValue) => void;
  labels?: Partial<ProfileSettingsLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

/** Identity changes remount the form so a previous account's draft cannot leak. */
export function ProfileSettings(props: ProfileSettingsProps) { return <LocaleDirectionProvider dir={props.dir}><ProfileForm key={props.profile.id} {...props} /></LocaleDirectionProvider>; }

function ProfileForm({ profile, onSave, onSaved, labels: overrides, dir }: ProfileSettingsProps) {
  const labels = useComponentLabels("profileSettingsBlock", defaultProfileSettingsLabels, overrides);
  const direction = useLocaleDirection();
  const [saved, setSaved] = useState(profile);
  const [draft, setDraft] = useState(profile);
  const [attempted, setAttempted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ kind: "host"; message: string } | { kind: "mismatch" | "failed" } | null>(null);
  const [note, setNote] = useState<"cancelled" | "saved" | null>(null);
  const request = useRef<AbortController | null>(null);
  const name = useRef<HTMLInputElement>(null);
  const email = useRef<HTMLInputElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const returnToName = useRef(false);
  const dirty = draft.name !== saved.name || draft.email !== saved.email;
  useEffect(() => () => request.current?.abort(), []);
  useLayoutEffect(() => { if (pending) cancel.current?.focus(); else if (returnToName.current) { returnToName.current = false; name.current?.focus(); } }, [pending]);
  function update(patch: Partial<ProfileValue>) { setDraft(current => ({ ...current, ...patch })); setError(null); setNote(null); }
  function cancelSave() { request.current?.abort(); request.current = null; returnToName.current = true; setPending(false); setNote("cancelled"); }
  function reset() { request.current?.abort(); request.current = null; returnToName.current = pending; setPending(false); setDraft(saved); setAttempted(false); setError(null); setNote(null); if (!pending) name.current?.focus(); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current || !dirty) return;
    setAttempted(true);
    if (!draft.name.trim()) { name.current?.focus(); return; }
    if (!draft.email.trim() || !email.current?.validity.valid) { email.current?.focus(); return; }
    const controller = new AbortController();
    request.current = controller; setPending(true); setError(null); setNote(null);
    try {
      const result = await onSave({ ...draft, name: draft.name.trim(), email: draft.email.trim() }, { signal: controller.signal });
      if (controller.signal.aborted || request.current !== controller) return;
      if (result.id !== profile.id) { setError({ kind: "mismatch" }); return; }
      setSaved(result); setDraft(result); setNote("saved"); onSaved?.(result);
    } catch (failure: unknown) {
      if (controller.signal.aborted || request.current !== controller) return;
      setError(failure instanceof Error && failure.message.trim() ? { kind: "host", message: failure.message } : { kind: "failed" });
    } finally {
      if (request.current === controller) { request.current = null; returnToName.current = cancel.current !== null && cancel.current.ownerDocument.activeElement === cancel.current; setPending(false); }
    }
  }
  const errorText = error?.kind === "host" ? error.message : error ? labels[error.kind] : "";
  return <form dir={dir ?? direction} className="pk-profile-settings" aria-label={labels.label} noValidate onSubmit={event => { void submit(event); }} onReset={event => { event.preventDefault(); reset(); }}>
    <div className="pk-profile-summary"><Avatar name={saved.name} size="lg" decorative /><div><strong><bdi>{saved.name}</bdi></strong><p><bdi>{saved.email}</bdi></p></div></div>
    <FormSection heading={labels.heading} description={labels.description}>
      <TextField ref={name} label={labels.name} name="name" autoComplete="name" required disabled={pending} value={draft.name} onChange={event => update({ name: event.target.value })} onInvalid={() => setAttempted(true)} error={attempted && !draft.name.trim() ? labels.invalidName : undefined} />
      <TextField ref={email} label={labels.email} name="email" autoComplete="email" type="email" required disabled={pending} value={draft.email} onChange={event => update({ email: event.target.value })} onInvalid={() => setAttempted(true)} error={attempted && (!draft.email.trim() || email.current?.validity.typeMismatch) ? labels.invalidEmail : undefined} />
    </FormSection>
    <SaveStatus state={error ? "error" : pending ? "saving" : note === "saved" ? "saved" : dirty ? "dirty" : "idle"} role={error ? "alert" : "status"}>{errorText || (pending ? labels.saving : note ? labels[note] : dirty ? labels.dirty : labels.clean)}</SaveStatus>
    <div className="pk-settings-actions">
      <Button type="submit" loading={pending} disabled={!dirty && !pending}>{error ? labels.retry : labels.save}</Button>
      {/* Keep the cancel control separate so its click cannot trigger the newly rendered native reset. */}
      {pending ? <Button key="cancel" ref={cancel} variant="outline" onClick={cancelSave}>{labels.cancel}</Button> : <Button key="reset" type="reset" variant="ghost" disabled={!dirty}>{labels.reset}</Button>}
    </div>
  </form>;
}

export interface AppearanceSettingsProps {
  /** Scope by account/workspace; avoid sharing a key between unrelated contexts. */
  storageKey: string;
  initialValue?: AppearanceValue;
  onValueChange?: (value: AppearanceValue) => void;
  locales?: AppearancePreferencesProps["locales"];
  labels?: Partial<AppearanceSettingsLabels>;
  preferenceLabels?: AppearancePreferencesProps["labels"];
  dir?: "ltr" | "rtl" | "auto";
}
const defaultAppearance: AppearanceValue = { theme: "neutral", mode: "system" };
const noLocales: NonNullable<AppearanceSettingsProps["locales"]> = [];
function normalizePreferences(value: AppearanceValue, locales: NonNullable<AppearanceSettingsProps["locales"]>, fallback: AppearanceValue): AppearanceValue {
  const density = value.density === "compact" || value.density === "default" ? value.density : fallback.density === "compact" ? "compact" : "default";
  const locale = locales.find(option => option.value === value.locale)?.value ?? locales.find(option => option.value === fallback.locale)?.value ?? locales[0]?.value;
  return { theme: value.theme, mode: value.mode, density, ...(locale ? { locale } : {}) };
}
function readAppearance(raw: string | null, locales: NonNullable<AppearanceSettingsProps["locales"]>, fallback: AppearanceValue): AppearanceValue | null {
  if (!raw) return null;
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return null; }
  if (!value || typeof value !== "object" || !("theme" in value) || !("mode" in value)) return null;
  const theme = themeNames.find(item => item === value.theme);
  if (!theme || (value.mode !== "light" && value.mode !== "dark" && value.mode !== "system")) return null;
  return normalizePreferences({ theme, mode: value.mode, ...("density" in value && (value.density === "default" || value.density === "compact") ? { density: value.density } : {}), ...("locale" in value && typeof value.locale === "string" ? { locale: value.locale } : {}) }, locales, fallback);
}

/** A copyable local preference recipe. It never mutates the document theme. */
export function AppearanceSettings(props: AppearanceSettingsProps) { return <LocaleDirectionProvider dir={props.dir}><StoredAppearance key={props.storageKey} {...props} /></LocaleDirectionProvider>; }
function StoredAppearance({ storageKey, initialValue = defaultAppearance, onValueChange, locales = noLocales, labels: overrides, preferenceLabels, dir }: AppearanceSettingsProps) {
  const labels = useComponentLabels("appearanceSettingsBlock", defaultAppearanceSettingsLabels, overrides);
  const direction = useLocaleDirection();
  const [value, setValue] = useState(() => normalizePreferences(initialValue, locales, initialValue));
  const [storageNote, setStorageNote] = useState<"unavailable" | "saved" | "changed" | null>(null);
  const [ready, setReady] = useState(false);
  const callback = useRef(onValueChange);
  callback.current = onValueChange;
  const initial = useRef(initialValue);
  const options = useRef(locales);
  options.current = locales;
  const current = useRef<AppearanceValue | null>(null);
  const localeValues = JSON.stringify(locales.map(locale => locale.value));
  useEffect(() => {
    let restored = normalizePreferences(initial.current, options.current, initial.current);
    try { restored = readAppearance(localStorage.getItem(storageKey), options.current, initial.current) ?? restored; }
    catch { setStorageNote("unavailable"); }
    current.current = restored; setValue(restored); callback.current?.(restored);
    setReady(true);
  }, [storageKey]);
  useEffect(() => {
    if (!current.current) return;
    const supported = normalizePreferences(current.current, options.current, initial.current);
    if (supported.locale === current.current.locale) return;
    current.current = supported; setValue(supported); callback.current?.(supported);
  }, [localeValues]);
  function change(next: AppearanceValue) {
    const supported = normalizePreferences(next, options.current, initial.current);
    current.current = supported; setValue(supported); callback.current?.(supported);
    try { localStorage.setItem(storageKey, JSON.stringify(supported)); setStorageNote("saved"); }
    catch { setStorageNote("changed"); }
  }
  return <FormSection dir={dir ?? direction} heading={labels.heading} description={labels.description}>
    <AppearancePreferences {...(preferenceLabels ? { labels: preferenceLabels } : {})} value={value} onValueChange={change} locales={locales} disabled={!ready} />
    <p className="pk-settings-note" role="status">{storageNote ? labels[storageNote] : value.mode === "system" ? labels.system : null}</p>
  </FormSection>;
}
