import { useState } from "react";
import { ContentWebsiteExample } from "./content-website-example.js";
import { ChartExtensionsExample } from "./chart-extensions-example.js";
import "./website-preview.css";

export function ContentReportingPreview({ id }: { id: string }) {
  const [variant, setVariant] = useState<"product" | "studio">("product");
  if (id === "chart-extensions") return <ChartExtensionsExample />;
  return <div className="website-preview">
    <label className="website-preview-variant">Website example
      <select className="pk-select" value={variant} onChange={event => setVariant(event.target.value === "studio" ? "studio" : "product")}>
        <option value="product">Product website</option>
        <option value="studio">Studio website</option>
      </select>
    </label>
    <ContentWebsiteExample key={variant} variant={variant} />
  </div>;
}
