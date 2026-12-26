import { useState } from "react";
import { Button, RangeSliderField, SliderField } from "@evenkit/ui";
import "./forms-preview.css";

export function SliderFieldPreview() {
  const [range, setRange] = useState<readonly [number, number]>([20, 80]);
  const [result, setResult] = useState("");
  const [disabled, setDisabled] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  return <div className="forms-preview forms-preview-stack">
    <form aria-label="Opacity settings" className="forms-preview-stack" onSubmit={event => {
      event.preventDefault(); setResult(`Opacity: ${new FormData(event.currentTarget).get("opacity")}.`);
    }}>
      <SliderField label="Overlay opacity" name="opacity" defaultValue={0.3} min={0} max={1} step={0.05}
        locale="de-AT" labels={{ value: "Opacity value" }}
        hint="Adjust the handle or enter a value from 0 to 1 in steps of 0,05." />
      <div className="forms-preview-actions"><Button type="submit">Apply opacity</Button><Button type="reset" variant="outline">Reset opacity</Button></div>
    </form>
    <form aria-label="Budget range" className="forms-preview-stack forms-preview-secondary" onReset={() => setRange([20, 80])}
      onSubmit={event => {
        event.preventDefault(); const values = new FormData(event.currentTarget);
        setResult(`Budget: ${values.get("budgetMin")} to ${values.get("budgetMax")}.`);
      }}>
      <RangeSliderField label="Budget" names={["budgetMin", "budgetMax"]} value={range} onValueChange={setRange}
        min={0} max={100} step={5} minStepsBetweenValues={2}
        labels={{ lower: "Minimum budget", upper: "Maximum budget" }}
        hint="Keep at least 10 between the bounds. Neither handle can cross the other." />
      <div className="forms-preview-actions"><Button type="submit">Apply budget</Button><Button type="reset" variant="outline">Reset budget</Button>
        <Button variant="ghost" onClick={() => setRange([30, 60])}>Set budget to 30–60</Button></div>
    </form>
    <section className="forms-preview-stack forms-preview-secondary" aria-label="Slider states">
      <SliderField label="Reading width" defaultValue={60} min={20} max={100} step={5} dir="rtl"
        labels={{ value: "Reading width value" }} hint="Right-to-left direction reverses the horizontal arrow keys." />
      <RangeSliderField label="Weight range" defaultValue={[0.1, 0.6]} min={0} max={1} step={0.1} minStepsBetweenValues={2}
        labels={{ lower: "Minimum weight", upper: "Maximum weight" }} hint="Decimal bounds keep a minimum distance of 0.2." />
      <form aria-label="Capacity settings">
        <fieldset disabled={disabled} className="pk-fieldset"><legend className="pk-fieldset-legend">Availability</legend>
          <SliderField label="Reserved capacity" name="capacity" defaultValue={40} readOnly={readOnly} labels={{ value: "Capacity value" }} />
        </fieldset>
      </form>
      <div className="forms-preview-actions">
        <Button variant="outline" onClick={() => setDisabled(current => !current)}>{disabled ? "Enable capacity" : "Disable capacity"}</Button>
        <Button variant="outline" onClick={() => setReadOnly(current => !current)}>{readOnly ? "Edit capacity" : "Make capacity read-only"}</Button>
      </div>
    </section>
    <p role="status" className="forms-preview-note">{result}</p>
  </div>;
}
