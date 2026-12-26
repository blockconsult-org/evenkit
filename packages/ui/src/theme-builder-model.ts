import { brandSchema, createBrandCss, staticCssVariables, type Brand, type ColorMode, type ModeColors } from "@evenkit/tokens";
import type { CSSProperties } from "react";

interface ThemeBuilderIssueBase {
  path: readonly string[];
  /** Original schema message, retained for existing custom formatters. */
  message: string;
}
export type ThemeBuilderIssue = ThemeBuilderIssueBase & (
  | { code: "contrast"; mode: ColorMode; foreground: keyof ModeColors; background: keyof ModeColors; ratio: number; minimum: number }
  | { code: "minimum-length" | "maximum-length"; limit: number }
  | { code: "unknown-keys"; keys: readonly string[] }
  | { code: "invalid-type"; expected: string }
  | { code: "id" | "color" | "overlay" | "font-family" | "radius-format" | "radius-range" | "invalid-value" }
);

type SchemaIssue = Extract<ReturnType<typeof brandSchema.safeParse>, { success: false }>["error"]["issues"][number];
function brandIssue(issue: SchemaIssue): ThemeBuilderIssue {
  const base = { path: issue.path.map(String), message: issue.message };
  const role = (value: unknown): value is keyof ModeColors => typeof value === "string" && Object.hasOwn(defaultColorLabels, value);
  if (issue.code === "custom") {
    const details = issue.params;
    if (details?.kind === "contrast" && (details.mode === "light" || details.mode === "dark")
      && role(details.foreground) && role(details.background) && typeof details.ratio === "number" && typeof details.minimum === "number") {
      return { ...base, code: "contrast", mode: details.mode, foreground: details.foreground, background: details.background, ratio: details.ratio, minimum: details.minimum };
    }
    if (base.path[0] === "fontFamily" || base.path[0] === "headingFamily") return { ...base, code: "font-family" };
    if (base.path[0] === "radius") return { ...base, code: "radius-range" };
  }
  if (issue.code === "invalid_type") return { ...base, code: "invalid-type", expected: issue.expected };
  if (issue.code === "unrecognized_keys") return { ...base, code: "unknown-keys", keys: issue.keys };
  if (issue.code === "too_small" && typeof issue.minimum === "number") return { ...base, code: "minimum-length", limit: issue.minimum };
  if (issue.code === "too_big" && typeof issue.maximum === "number") return { ...base, code: "maximum-length", limit: issue.maximum };
  if (issue.code === "invalid_format") {
    if (base.path[0] === "id") return { ...base, code: "id" };
    if (base.path[0] === "radius") return { ...base, code: "radius-format" };
    if (base.path[0] === "modes") return { ...base, code: base.path[2] === "overlay" ? "overlay" : "color" };
  }
  return { ...base, code: "invalid-value" };
}

export interface ThemeBuilderExport {
  filename: string;
  content: string;
  mimeType: string;
}

export function inspectBrand(input: unknown): { success: true; brand: Brand } | { success: false; issues: ThemeBuilderIssue[] } {
  const result = brandSchema.safeParse(input);
  return result.success ? { success: true, brand: result.data } : {
    success: false,
    issues: result.error.issues.map(brandIssue),
  };
}

/** This surface is deliberately portal-free. Every preview variable is local. */
export function brandPreviewStyle(brand: Brand, mode: ColorMode): CSSProperties {
  const colors = Object.fromEntries(Object.entries(brand.modes[mode]).map(([role, value]) => [
    role.startsWith("chart-series-") ? `--pk-${role}` : `--pk-color-${role}`, value,
  ]));
  return {
    ...staticCssVariables,
    ...colors,
    "--pk-font-family-sans": brand.fontFamily,
    "--pk-font-family-heading": brand.headingFamily,
    "--pk-radius-sm": brand.radius.sm,
    "--pk-radius-md": brand.radius.md,
    "--pk-radius-lg": brand.radius.lg,
    colorScheme: mode,
  } as CSSProperties;
}

export function brandExports(brand: Brand): { json: ThemeBuilderExport; css: ThemeBuilderExport } {
  return {
    json: { filename: `${brand.id}.json`, content: `${JSON.stringify(brand, null, 2)}\n`, mimeType: "application/json" },
    css: { filename: `${brand.id}.css`, content: createBrandCss(brand), mimeType: "text/css" },
  };
}

export const themeColorGroups = [
  { id: "surfaces", roles: ["bg", "bg-muted", "surface", "surface-elevated", "fg", "fg-muted", "border", "border-strong"] },
  { id: "actions", roles: ["accent", "accent-hover", "on-accent", "accent-soft", "ring"] },
  { id: "states", roles: ["danger", "danger-hover", "on-danger", "danger-bg", "warning", "warning-bg", "success", "success-bg"] },
  { id: "charts", roles: ["chart-series-1", "chart-series-2", "chart-series-3", "chart-series-4", "chart-series-5", "chart-series-6"] },
  { id: "overlay", roles: ["overlay"] },
] as const satisfies readonly { id: string; roles: readonly (keyof ModeColors)[] }[];

export const defaultColorLabels: Record<keyof ModeColors, string> = {
  bg: "Page background", "bg-muted": "Muted background", surface: "Surface", "surface-elevated": "Elevated surface",
  fg: "Text", "fg-muted": "Secondary text", border: "Border", "border-strong": "Control border",
  accent: "Accent", "accent-hover": "Accent hover", "on-accent": "Text on accent", "accent-soft": "Accent highlight", ring: "Focus ring",
  danger: "Error", "danger-hover": "Error hover", "on-danger": "Text on error", "danger-bg": "Error background",
  warning: "Warning", "warning-bg": "Warning background", success: "Success", "success-bg": "Success background",
  "chart-series-1": "Chart series 1", "chart-series-2": "Chart series 2", "chart-series-3": "Chart series 3",
  "chart-series-4": "Chart series 4", "chart-series-5": "Chart series 5", "chart-series-6": "Chart series 6", overlay: "Backdrop",
};
