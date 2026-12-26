import { useState } from "react";
import { ThemeBuilder } from "@evenkit/ui";
import "./forms-preview.css";

export function ThemeBuilderPreview() {
  const [lastChanged, setLastChanged] = useState("");
  return <div className="forms-preview-stack">
    <ThemeBuilder onValidChange={brand => setLastChanged(brand.name)} />
    {lastChanged ? <p className="forms-preview-note">Latest valid configuration: {lastChanged}</p> : null}
  </div>;
}
