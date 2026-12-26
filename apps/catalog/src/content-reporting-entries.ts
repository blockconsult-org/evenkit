import { projectUrl } from "./site-info.js";
import type { CatalogEntry } from "./catalog-types.js";
import { websiteContentExampleSource as websiteSource, chartExtensionsExampleSource as chartSource } from "./workflow-example-sources.js";

export const contentReportingEntries: readonly CatalogEntry[] = [
  { id: "website-content", name: "Website content and examples", group: "Compositions", description: "Pricing, testimonials, logos, team profiles, searchable resources, case studies, and image galleries in complete product and studio websites.", tags: ["website", "pricing", "testimonials", "logos", "about", "team", "gallery", "resources", "case studies"], source: "Original Evenkit compositions", sourceUrl: projectUrl, usage: websiteSource },
  { id: "chart-extensions", name: "Donut, sparkline, heatmap and scatter", group: "Compositions", description: "Four chart types with written summaries, legends, keyboard inspection, data tables, and empty/error recovery.", tags: ["chart", "donut", "sparkline", "heatmap", "scatter", "reporting", "accessibility"], source: "Original Evenkit chart compositions · D3 shape", sourceUrl: "https://d3js.org/d3-shape", usage: chartSource },
];
