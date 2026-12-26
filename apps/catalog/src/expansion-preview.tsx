import { lazy } from "react";

const InlineEditPreview = lazy(() => import("./inline-edit-preview.js").then(module => ({ default: module.InlineEditPreview })));
const RepeatableFieldsPreview = lazy(() => import("./repeatable-fields-preview.js").then(module => ({ default: module.RepeatableFieldsPreview })));
const SliderFieldPreview = lazy(() => import("./slider-field-preview.js").then(module => ({ default: module.SliderFieldPreview })));
const ExtraControlsPreview = lazy(() => import("./extra-controls-preview.js").then(module => ({ default: module.ExtraControlsPreview })));
const ThemeBuilderPreview = lazy(() => import("./theme-builder-preview.js").then(module => ({ default: module.ThemeBuilderPreview })));
const FormIntegrationPreview = lazy(() => import("./form-integration-preview.js").then(module => ({ default: module.FormIntegrationPreview })));
const LocalizationPreview = lazy(() => import("./localization-preview.js").then(module => ({ default: module.LocalizationPreview })));
const TableExpansionPreview = lazy(() => import("./table-expansion-preview.js").then(module => ({ default: module.TableExpansionPreview })));

export function ExpansionPreview({ id }: { id: string }) {
  if (id === "inline-edit") return <InlineEditPreview />;
  if (id === "repeatable-fields") return <RepeatableFieldsPreview />;
  if (id === "slider-field") return <SliderFieldPreview />;
  if (id === "otp-field" || id === "split-button") return <ExtraControlsPreview id={id} />;
  if (id === "theme-builder") return <ThemeBuilderPreview />;
  if (id === "form-integration") return <FormIntegrationPreview />;
  if (id === "localization") return <LocalizationPreview />;
  if (id === "expanded-table-rows" || id === "saved-table-views" || id === "virtualized-table" || id === "editable-table") return <TableExpansionPreview id={id} />;
  return null;
}
