import { useCallback, useRef, useState, type ReactNode } from "react";
import { Button, LocaleProvider, TextField, type NotificationGroup } from "@evenkit/ui";
import { OnboardingWizard, type WizardDraftStorage } from "../../../registry/blocks/onboarding-wizard.js";
import { NotificationCenter } from "../../../registry/blocks/notification-center.js";
import { NotificationPreferences } from "../../../registry/blocks/notification-preferences.js";
import { RecoveryPage } from "../../../registry/blocks/recovery-page.js";
import { registryBlockMessages } from "./registry-block-localization-messages.js";

type Language = "en" | "de" | "ar";
function BlockScope({ name, children }: { name: string; children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("en");
  return <section className="forms-preview-stack forms-preview-secondary" aria-label={name}>
    <h3>{name}</h3><div className="forms-preview-actions" role="group" aria-label={`${name} language`}>
      {(["en", "de", "ar"] as const).map(value => <Button key={value} variant="outline" aria-pressed={language === value} onClick={() => setLanguage(value)}>{value === "en" ? "English" : value === "de" ? "Deutsch" : "العربية"}</Button>)}
    </div>
    <LocaleProvider locale={language === "de" ? "de-DE" : language === "ar" ? "ar-u-nu-arab" : "en-US"} dir={language === "ar" ? "rtl" : "ltr"} messages={registryBlockMessages[language]}>{children}</LocaleProvider>
  </section>;
}

/** Deliberately retains cancelled requests so stale completions can be exercised. */
function useHeldRequest() {
  const releases = useRef<(() => void)[]>([]);
  const [started, setStarted] = useState(0);
  const [held, setHeld] = useState(0);
  const run = useCallback((fail = false) => new Promise<void>((resolve, reject) => {
    setStarted(value => value + 1); setHeld(value => value + 1);
    releases.current.push(() => { setHeld(value => value - 1); if (fail) reject(null); else resolve(); });
  }), []);
  return { run, control: <div className="forms-preview-actions"><Button variant="outline" disabled={held === 0} onClick={() => releases.current.shift()?.()}>Complete next request</Button><output data-testid="block-request-count">Requests: {started}</output></div> };
}

function WizardExample() {
  const held = useHeldRequest();
  const attempts = useRef(0);
  const [storage] = useState<WizardDraftStorage<{ name: string }>>(() => ({ load: async () => null, save: () => held.run(), clear: async () => {} }));
  return <BlockScope name="Localized copied wizard">
    <OnboardingWizard initialData={{ name: "" }} storage={storage}
      steps={[{ id: "name", title: "Host workspace", validate: data => data.name.trim() ? [] : [{ fieldId: "localized-wizard-name", message: "Host name is required." }],
        render: ({ data, update, errors }) => <TextField id="localized-wizard-name" label="Host workspace name" value={data.name} error={errors[0]?.message} onChange={event => update({ name: event.target.value })} /> }]}
      renderReview={data => <p>Host review: {data.name}</p>} onSubmit={() => held.run(++attempts.current === 1)} />
    {held.control}
  </BlockScope>;
}

const channels = [{ id: "email", label: "Host email", description: "Host delivery description" }];
const categories = [{ id: "news", label: "Host updates" }, { id: "security", label: "Host security", policies: { email: { required: "Host account policy" } } }];
const initialPreferences = { news: { email: false }, security: { email: true } };
function PreferencesExample() {
  const held = useHeldRequest();
  const attempts = useRef(0);
  return <BlockScope name="Localized copied preferences">
    <NotificationPreferences contextKey="localized-registry-preferences" revision={1} channels={channels} categories={categories} value={initialPreferences}
      onSave={async draft => { await held.run(++attempts.current === 1); return draft; }} />
    {held.control}
  </BlockScope>;
}

function CenterExample() {
  const held = useHeldRequest();
  const attempts = useRef(0);
  const [groups, setGroups] = useState<readonly NotificationGroup[]>([{ id: "host", label: "Host group", items: [{ id: "notice", title: "Host notification", read: false }] }]);
  return <BlockScope name="Localized copied notifications">
    <NotificationCenter contextKey="localized-registry-notifications" groups={groups} page={1} pageCount={2}
      onOperation={() => held.run(++attempts.current === 1)}
      onCommit={operation => { if (operation.type === "read") setGroups(current => current.map(group => ({ ...group, items: group.items.map(item => operation.ids.includes(item.id) ? { ...item, read: operation.read } : item) }))); }}
      onLoadPage={async () => { await held.run(); return { groups, page: 1, pageCount: 2 }; }} onPageLoaded={() => {}} />
    {held.control}
    <RecoveryPage kind="offline" headingAs="h4" action={<Button variant="outline">Host reconnect action</Button>} />
  </BlockScope>;
}

export function LocalizedRegistryBlocksPreview() { return <><WizardExample /><PreferencesExample /><CenterExample /></>; }
