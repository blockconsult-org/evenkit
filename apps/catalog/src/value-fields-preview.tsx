import { useState } from "react";
import { Button, CurrencyField, Fieldset, FormActions, MultiSelect, NumberField, PercentageField, SelectField, TokenInput, UnitField, type ComboboxOption } from "@evenkit/ui";
import "./value-fields-preview.css";

const people: readonly ComboboxOption[] = [
  { value: "alex", label: "Alex Morgan", description: "Design lead" },
  { value: "sam", label: "Sam Rivera", description: "Engineering" },
  { value: "lee", label: "Lee Chen", description: "Research" },
  { value: "jules", label: "Jules Bennett", description: "Operations" },
  { value: "mika", label: "Mika Anderson", description: "Customer support" },
  { value: "inactive", label: "Archived account", description: "This person is unavailable.", disabled: true },
];

function MultiSelectExample() {
  const [members, setMembers] = useState<string[]>(["alex", "sam", "lee", "jules"]);
  const [disabled, setDisabled] = useState(false);
  const [submitted, setSubmitted] = useState("");
  return <div className="value-fields-stack">
    <header className="value-fields-header"><h3>Release team</h3></header>
    <form className="value-fields-stack" aria-label="Project members form" onReset={() => { setMembers(["alex", "sam", "lee", "jules"]); setSubmitted(""); }} onSubmit={event => {
      event.preventDefault(); setSubmitted(`Members: ${new FormData(event.currentTarget).getAll("members").join(", ") || "none"}.`);
    }}>
      <MultiSelect label="Project members" name="members" required options={people} value={members} onValueChange={next => { setMembers(next); setSubmitted(""); }} maxVisible={2}
        placeholder="Search by name" hint="Backspace in an empty field removes the last selection." clearLabel="Clear project members" openLabel="Show project members" />
      <FormActions><Button type="submit">Capture members</Button><Button type="reset" variant="outline">Reset members</Button></FormActions>
      <p className="value-fields-note" role="status">{submitted || "Selections submit as repeated member IDs."}</p>
    </form>
    <section className="value-fields-secondary value-fields-stack" aria-label="Selection states">
      <header className="value-fields-header"><h4>Unavailable and read-only</h4><p>Existing selections remain visible when editing is unavailable.</p></header>
      <form className="value-fields-stack" aria-label="Reviewers form"><Fieldset legend="Team permissions" disabled={disabled}><MultiSelect label="Additional reviewers" name="reviewers" options={people} defaultValue={["lee"]} placeholder="Find a reviewer" /></Fieldset><Button type="reset" variant="outline">Reset reviewers</Button></form>
      <Button variant="outline" onClick={() => setDisabled(!disabled)}>{disabled ? "Enable reviewer fieldset" : "Disable reviewer fieldset"}</Button>
      <MultiSelect label="Read-only owners" options={people} value={["alex", "sam"]} readOnly placeholder="From workspace settings" />
      <MultiSelect label="Remote reviewers" options={[]} loading loadingMessage="Looking up reviewers…" placeholder="Looking up reviewers…" />
    </section>
  </div>;
}
function TokenExample() {
  const [submitted, setSubmitted] = useState("");
  const [disabled, setDisabled] = useState(false);
  return <div className="value-fields-stack">
    <header className="value-fields-header"><h3>Release labels</h3></header>
    <form className="value-fields-stack" aria-label="Project labels form" onReset={() => setSubmitted("")} onSubmit={event => { event.preventDefault(); setSubmitted(`Labels: ${new FormData(event.currentTarget).getAll("labels").join(", ")}.`); }}>
      <TokenInput label="Project labels" name="labels" required defaultValue={["Planning"]} maxTokens={5} maxVisible={2}
        onValueChange={() => setSubmitted("")} placeholder="Add a label" hint="Press Enter or comma to add a label. Paste a comma-separated list to add several."
        validateToken={token => token.length > 24 ? "Keep each label under 25 characters." : undefined} />
      <FormActions><Button type="submit">Capture labels</Button><Button type="reset" variant="outline">Reset labels</Button></FormActions>
      <p role="status" className="value-fields-note">{submitted || "Duplicate labels ignore case and keep the existing spelling."}</p>
    </form>
    <section className="value-fields-secondary value-fields-stack">
      <Fieldset legend="Label permissions" disabled={disabled}><TokenInput label="Internal labels" name="internalLabels" defaultValue={["Internal", "Review"]} placeholder="Add a label" /></Fieldset>
      <Button variant="outline" onClick={() => setDisabled(!disabled)}>{disabled ? "Enable label fieldset" : "Disable label fieldset"}</Button>
      <TokenInput label="Read-only labels" defaultValue={["Approved", "Release"]} readOnly placeholder="From the release template" />
    </section>
  </div>;
}
function NumberExample() {
  const [locale, setLocale] = useState("de-AT");
  const [quantity, setQuantity] = useState<number | null>(12.5);
  const [submitted, setSubmitted] = useState("");
  const [disabled, setDisabled] = useState(false);
  return <div className="value-fields-stack">
    <header className="value-fields-header"><h3>Order quantity</h3><p>Decimal values keep their meaning when the display locale changes.</p></header>
    <SelectField label="Number locale" value={locale} onValueChange={setLocale} options={[{ value: "de-AT", label: "German · Austria" }, { value: "en-US", label: "English · United States" }, { value: "ar-EG", label: "Arabic · Egypt" }]} />
    <form className="value-fields-stack" aria-label="Quantity form" onReset={() => { setQuantity(12.5); setSubmitted(""); }} onSubmit={event => { event.preventDefault(); setSubmitted(`Quantity: ${new FormData(event.currentTarget).get("quantity")}.`); }}>
      <NumberField label="Quantity" name="quantity" value={quantity} onValueChange={next => { setQuantity(next); setSubmitted(""); }} locale={locale} min={0} max={100} step={0.1} maximumFractionDigits={1} required
        hint={`Choose a value from 0 to 100 in steps of ${new Intl.NumberFormat(locale).format(0.1)}.`} />
      <FormActions><Button type="submit">Capture quantity</Button><Button type="reset" variant="outline">Reset quantity</Button></FormActions>
      <p className="value-fields-note" role="status">{submitted || `Stored quantity: ${quantity ?? "empty"}.`}</p>
    </form>
    <section className="value-fields-secondary value-fields-stack">
      <Fieldset legend="Quantity permissions" disabled={disabled}><NumberField label="Reserved quantity" name="reserved" defaultValue={25} min={0} /></Fieldset>
      <Button variant="outline" onClick={() => setDisabled(!disabled)}>{disabled ? "Enable quantity fieldset" : "Disable quantity fieldset"}</Button>
      <NumberField label="Approved quantity" defaultValue={50} readOnly />
    </section>
  </div>;
}
function RecipesExample() {
  const [submitted, setSubmitted] = useState("");
  return <form className="value-fields-stack" aria-label="Budget form" onReset={() => setSubmitted("")} onSubmit={event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const rate = data.get("rate");
    const weight = data.get("weight");
    setSubmitted(`Budget: ${data.get("budget")} EUR · Contingency: ${rate ? `${rate}%` : "not set"} · Weight: ${weight ? `${weight} kg` : "not set"}.`);
  }}>
    <header className="value-fields-header"><h3>Shipment budget</h3></header>
    <CurrencyField label="Project budget" name="budget" currency="EUR" locale="de-AT" defaultValue={1250.5} min={0} required onValueChange={() => setSubmitted("")} hint="Enter euros and cents using a decimal comma." />
    <div className="value-fields-grid">
      <PercentageField label="Contingency" name="rate" defaultValue={12.5} min={0} max={100} maximumFractionDigits={2} onValueChange={() => setSubmitted("")} hint="Enter a percentage from 0 to 100." />
      <UnitField label="Shipment weight" name="weight" unit="kg" defaultValue={2.75} min={0} maximumFractionDigits={2} onValueChange={() => setSubmitted("")} hint="Use up to two decimal places." />
    </div>
    <FormActions><Button type="submit">Capture budget</Button><Button type="reset" variant="outline">Reset budget</Button></FormActions>
    <p className="value-fields-note" role="status">{submitted || "The form sends plain numbers in euros, percentage points and kilograms."}</p>
    <section className="value-fields-secondary"><CurrencyField label="Yen budget" currency="JPY" locale="ja-JP" defaultValue={5000} min={0} hint="JPY uses zero decimal places by default." /></section>
  </form>;
}
export function ValueFieldsPreview({ id }: { id: string }) {
  if (id === "multi-select") return <MultiSelectExample />;
  if (id === "token-input") return <TokenExample />;
  if (id === "number-field") return <NumberExample />;
  return <RecipesExample />;
}
