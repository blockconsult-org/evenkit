import type { CatalogEntry } from "./catalog-types.js";

export const sliderFieldEntry: CatalogEntry = {
  id: "slider-field", name: "Sliders and ranges", group: "Controls", inventoryIds: ["B11"],
  description: "Adjust a number or range with named handles, keyboard controls, and editable numeric values.",
  tags: ["slider", "range", "number", "minimum", "maximum", "form", "B11"],
  source: "Base UI Slider · Evenkit numeric fields and validation",
  sourceUrl: "https://base-ui.com/react/components/slider",
  usage: `"use client";

import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { useState } from "react";
import { Button, RangeSliderField, SliderField } from "@evenkit/ui";

export function ReportSettings() {
  const [budget, setBudget] = useState<readonly [number, number]>([20, 80]);
  const [result, setResult] = useState("");
  return <form onReset={() => setBudget([20, 80])} onSubmit={event => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setResult("Opacity: " + values.get("opacity") + "; budget: " + values.get("budgetMin") + "–" + values.get("budgetMax"));
  }}>
    <SliderField label="Overlay opacity" name="opacity" defaultValue={0.3}
      min={0} max={1} step={0.05} labels={{ value: "Opacity value" }} />
    <RangeSliderField label="Budget" names={["budgetMin", "budgetMax"]}
      value={budget} onValueChange={setBudget} min={0} max={100} step={5}
      minStepsBetweenValues={2} labels={{ lower: "Minimum budget", upper: "Maximum budget" }} />
    <Button type="submit">Apply settings</Button>
    <Button type="reset" variant="outline">Reset settings</Button>
    <p role="status">{result}</p>
  </form>;
}

// Values are finite and on the min/step grid. Numeric alternatives keep invalid
// drafts editable and block native submission. Set dir="rtl" for RTL behavior.
`,
};
