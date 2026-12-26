import type { CatalogEntry } from "./catalog-types.js";

export const themeBuilderEntry: CatalogEntry = {
  id: "theme-builder", name: "Theme builder", group: "Compositions", inventoryIds: ["R07"],
  description: "Edit a complete brand, check contrast in both appearances, and export JSON or CSS without changing the surrounding page.",
  tags: ["brand", "theme", "colors", "contrast", "export", "import", "R07"],
  source: "Original kit composition · shared brand validation and scoped CSS variables",
  sourceUrl: "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html",
  usage: `"use client";

import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { themes } from "@evenkit/tokens";
import { ThemeBuilder } from "@evenkit/ui";

const initialBrand = {
  ...themes.neutral,
  id: "my-brand",
  name: "My brand",
  description: "Brand colors for my application.",
};

export function BrandEditor() {
  return <ThemeBuilder
    defaultValue={initialBrand}
    onValidChange={brand => {
      // Save this validated snapshot through your application's persistence layer.
      console.log(brand);
    }}
  />;
}

// Load exported CSS after @evenkit/tokens/css in the consumer app.
// Set data-kit-theme="my-brand" on <html>, plus data-kit-mode="light" or "dark".
// Omit data-kit-mode to follow the device appearance.
`,
};
