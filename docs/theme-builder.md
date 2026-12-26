# Theme builder

`ThemeBuilder` edits a complete Evenkit brand and exports the same JSON accepted by `validateBrand` and the same CSS produced by `createBrandCss`. It validates both light and dark colors after every edit. A contrast failure in the hidden appearance still blocks export.

```tsx
"use client";

import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { themes } from "@evenkit/tokens";
import { ThemeBuilder } from "@evenkit/ui";

const brand = {
  ...themes.neutral,
  id: "studio",
  name: "Studio",
  description: "Colors and typography for the studio application.",
};

export function BrandEditor() {
  return <ThemeBuilder defaultValue={brand} />;
}
```

## Editing and validation

The editor owns its draft. `defaultValue` accepts unknown input and calls the existing token validator once on mount; an invalid initial value throws. Omit it for a valid neutral starting brand. Change the component `key` to start a new editing session.

The editor exposes the name, theme ID, description, every semantic color in both appearances, body and heading font stacks, and small, medium and large corner radii. Fonts must already be installed or supplied by the consuming application. The starting-palette action replaces both color modes with one of the eight built-in palettes and preserves the remaining fields.

An invalid draft stays editable. The live preview keeps the last valid brand, and JSON/CSS exports are unavailable until the entire draft passes. Contrast messages identify the color pair, measured ratio and required ratio. Each validation link opens the relevant section, switches appearance when needed and focuses its field.

`onValidChange(brand)` receives a new validated snapshot after a valid edit, palette replacement or import. Invalid drafts do not invoke it. The callback does not persist anything automatically. If the host saves snapshots asynchronously, the host owns ordering, failures and persistence feedback. Mount the editor outside a submitting form; its inputs are editing state, not form submission data.

## Preview isolation

The specimen uses local CSS properties for all foundation values, semantic colors, `--pk-chart-series-1` through `--pk-chart-series-6`, fonts and radii. Only validated values reach those properties. The specimen deliberately contains no portalled components. Its form controls, status badges, progress display and chart swatches therefore share the scoped brand without changing the document root, catalog preferences or local storage.

The editor's own palette and appearance menus belong to the surrounding application and use its theme. If you extend the specimen with a dialog, select, tooltip or another portal, use a separate iframe document or a correctly styled portal container. Placing `createBrandCss()` output inside a nested element does not scope it: that output targets `:root`.

The specimen displays the brand's saved radii even when the host has selected square corners. Exported CSS retains the token package's shape override behavior; a consuming document with `data-kit-shape="square"` can flatten the brand's interactive controls.

## Import and export

Import accepts a complete JSON brand up to 128 KiB. It parses the input as unknown and runs the shared strict brand schema before applying anything. Invalid JSON, unknown fields, unsafe CSS values, missing appearances and failing contrast leave the current draft untouched. Import errors remain available beside the input.

Copy actions report pending, success and failure states. Downloads create a local JSON or CSS file and report that the download started. A browser can still cancel a download after it starts. The inspect-export disclosure exposes the exact generated text. `writeText` can supply a host clipboard adapter; its promise must reject when copying fails.

To consume the exported CSS, load it after `@evenkit/tokens/css` and set the document attributes:

```html
<html data-kit-theme="studio" data-kit-mode="dark">
```

Use `data-kit-mode="light"` for light appearance. Omit the mode attribute to follow the device setting. Alternatively, validate exported JSON on the consuming application's trusted boundary and generate CSS with `createBrandCss` from `@evenkit/tokens`. Generated filenames use the validated theme ID.

## Labels, direction and disabled state

`LocaleProvider` supplies `themeBuilder` and `themeBuilderColors` message namespaces. Instance `labels` and `colorLabels` override those messages. Labels include functions for issue counts, color-picker labels, palette names and download notices. Contrast ratios and specimen percentages follow the scoped locale. Existing drafts and host-supplied brand content remain unchanged when the language changes; validation, import feedback, download notices and copy announcements use the current language.

`ThemeBuilderIssue` exposes typed diagnostic codes and validation paths. Contrast issues also include the appearance, foreground, background, measured ratio and required ratio; length issues include their limit, and unknown-property issues include the keys. `formatIssue` can override the complete diagnostic without parsing English messages. An empty override falls back to the standard localized diagnostic. The original schema `message` remains available for existing custom formatters.

Direction inherits from the locale scope or native DOM. An explicit `dir` scopes the editor, specimen and portalled menus independently. Native disclosures, fields, color pickers and buttons support keyboard use; the workbench stacks within narrow containers.

`disabled` prevents draft edits, imports, copies and downloads. Appearance switching and the specimen's demo controls remain available for inspection. This prop does not reset or discard the draft.

Public types are `ThemeBuilderProps`, `ThemeBuilderLabels`, `ThemeBuilderIssue` and `ThemeBuilderExport`.
