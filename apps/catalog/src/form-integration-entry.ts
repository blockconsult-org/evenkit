import type { CatalogEntry } from "./catalog-types.js";
import { formIntegrationSource } from "./form-integration-source.js";

export const formIntegrationEntry: CatalogEntry = {
  id: "form-integration", name: "Form integration", group: "Compositions",
  description: "Register native fields and controlled choices with React Hook Form and Zod, including repeatable contacts, server errors, cancellation, and reset.",
  tags: ["form", "react-hook-form", "zod", "validation", "integration", "repeatable"],
  source: "React Hook Form + Zod · optional application integration",
  sourceUrl: "https://react-hook-form.com/docs/useform", usage: formIntegrationSource,
};
