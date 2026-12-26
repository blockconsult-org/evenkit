import { useState } from "react";
import { ContentWebsiteExample } from "./content-website-example.js";
import { ChartExtensionsExample } from "./chart-extensions-example.js";

export function ContentReportingPreview({ id }: { id: string }) {
  const [variant, setVariant] = useState<"product" | "studio">("product");
  if (id === "chart-extensions") return <ChartExtensionsExample />;
  return <div><label>Website example<select className="pk-select" value={variant} onChange={event => setVariant(event.target.value === "studio" ? "studio" : "product")}><option value="product">Product website</option><option value="studio">Studio website</option></select></label><ContentWebsiteExample key={variant} variant={variant} /></div>;
}
