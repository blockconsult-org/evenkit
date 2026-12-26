import type { CatalogEntry } from "./catalog-types.js";
import { inlineEditEntry } from "./inline-edit-entry.js";
import { repeatableFieldsEntry } from "./repeatable-fields-entry.js";
import { sliderFieldEntry } from "./slider-field-entry.js";
import { extraControlsEntries } from "./extra-controls-entries.js";
import { themeBuilderEntry } from "./theme-builder-entry.js";
import { formIntegrationEntry } from "./form-integration-entry.js";
import { localizationEntry } from "./localization-entry.js";
import { tableExpansionEntries } from "./table-expansion-entries.js";

export const expansionEntries: readonly CatalogEntry[] = [inlineEditEntry, repeatableFieldsEntry, sliderFieldEntry, ...extraControlsEntries, themeBuilderEntry, formIntegrationEntry, localizationEntry, ...tableExpansionEntries];
