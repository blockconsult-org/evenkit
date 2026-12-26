"use client";

import { useEffect, useId, useMemo, useRef, useState, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from "react";
import { themes, themeNames, validateBrand, type Brand, type ColorMode, type ModeColors, type ThemeName } from "@evenkit/tokens";
import { Button } from "./button.js";
import { ChevronDownIcon } from "./icons.js";
import { classes } from "./classes.js";
import { Badge } from "./feedback.js";
import { TextField, TextareaField } from "./field.js";
import { SelectField } from "./select.js";
import { CopyAction, Progress, Switch } from "./selection-controls.js";
import { LocaleDirectionProvider, useComponentLabels, useLocaleDirection, useLocaleFormatters } from "./localization.js";
import { brandExports, brandPreviewStyle, defaultColorLabels, inspectBrand, themeColorGroups, type ThemeBuilderExport, type ThemeBuilderIssue } from "./theme-builder-model.js";

export type { ThemeBuilderExport, ThemeBuilderIssue } from "./theme-builder-model.js";

export interface ThemeBuilderLabels {
  title: string; description: string; identity: string; name: string; id: string; idHint: string; brandDescription: string;
  palette: string; applyPalette: string; paletteHint: string; mode: string; light: string; dark: string;
  surfaces: string; actions: string; states: string; charts: string; overlay: string; typography: string;
  fontFamily: string; headingFamily: string; fontHint: string; radiusSmall: string; radiusMedium: string; radiusLarge: string; radiusHint: string;
  preview: string; previewHint: string; previewStale: string; previewName: string; previewNameValue: string;
  previewAction: string; previewSecondary: string; previewActionDone: string; previewSwitch: string;
  previewSuccess: string; previewWarning: string; previewError: string; previewProgress: string; previewChart: string;
  valid: string; issues: string; invalidSummary: (count: number, formattedCount?: string) => string; chooseColor: (name: string) => string;
  export: string; exportHint: string; exportUnavailable: string; copyJson: string; copyCss: string; downloadJson: string; downloadCss: string;
  copying: string; copied: string; copyError: string; downloaded: (filename: string) => string; downloadError: string;
  jsonOutput: string; cssOutput: string; showOutput: string; import: string; importHint: string; importInput: string;
  importAction: string; importInvalid: string; importTooLarge: string; imported: string;
  defaultName: string; defaultDescription: string; paletteName: (name: ThemeName, fallback: string) => string;
  issueAt: (path: string, message: string) => string; invalidValue: string; invalidType: string; invalidId: string;
  invalidColor: string; invalidOverlay: string; invalidFontFamily: string; invalidRadius: string; radiusTooLarge: string;
  minimumLength: (limit: string) => string; maximumLength: (limit: string) => string; unknownKeys: (keys: string) => string;
  contrast: (foreground: string, background: string, ratio: string, minimum: string) => string;
}

declare module "./localization.js" {
  interface KitMessageCatalog { themeBuilder: ThemeBuilderLabels; themeBuilderColors: Record<keyof ModeColors, string> }
}

const defaultLabels: ThemeBuilderLabels = {
  title: "Theme builder", description: "Edit a brand, check both appearances, and export its configuration.",
  identity: "Brand details", name: "Brand name", id: "Theme ID", idHint: "Lowercase letters, numbers and hyphens; start with a letter.", brandDescription: "Description",
  palette: "Starting palette", applyPalette: "Replace colors", paletteHint: "Replaces colors in both appearances. Your name, fonts and corners stay.",
  mode: "Editing appearance", light: "Light", dark: "Dark", surfaces: "Surfaces and text", actions: "Actions and focus", states: "Status colors", charts: "Chart colors", overlay: "Backdrop",
  typography: "Typography and corners", fontFamily: "Body font", headingFamily: "Heading font", fontHint: "Use installed font names or a font stack. This builder does not load fonts.",
  radiusSmall: "Small radius", radiusMedium: "Medium radius", radiusLarge: "Large radius", radiusHint: "Use px or rem; maximum 32px or 2rem.",
  preview: "Live brand preview", previewHint: "Your changes apply only to this sample project.", previewStale: "Preview shows the last valid brand while you correct the draft.",
  previewName: "Project name", previewNameValue: "Website refresh", previewAction: "Save project", previewSecondary: "Reset preview", previewActionDone: "Preview saved. No request was sent.",
  previewSwitch: "Email updates", previewSuccess: "Approved", previewWarning: "Needs review", previewError: "Action required", previewProgress: "Review progress", previewChart: "Chart palette",
  valid: "Both appearances pass validation.", issues: "Validation details", invalidSummary: (count, formattedCount) => `${formattedCount ?? count} ${count === 1 ? "issue needs" : "issues need"} attention before export.`, chooseColor: name => `Choose ${name.toLowerCase()}`,
  export: "Export brand", exportHint: "Load the exported CSS after the token stylesheet, then set data-kit-theme on the document root to your theme ID.", exportUnavailable: "Correct the draft to enable export.",
  copyJson: "Copy JSON", copyCss: "Copy CSS", downloadJson: "Download JSON", downloadCss: "Download CSS", copying: "Copying…", copied: "Copied to clipboard.", copyError: "Could not copy. Download the file or try again.",
  downloaded: filename => `Download started: ${filename}`, downloadError: "Could not start the download. Try copying the output.", jsonOutput: "JSON export", cssOutput: "CSS export", showOutput: "Inspect export", import: "Import brand", importHint: "Paste a complete brand JSON configuration. Import replaces the current draft only after validation succeeds.", importInput: "Brand JSON", importAction: "Import JSON", importInvalid: "Enter valid JSON for a complete brand.", importTooLarge: "Use a JSON configuration smaller than 128 KiB.", imported: "Brand imported. Both appearances pass validation.",
  defaultName: "Custom brand", defaultDescription: "Custom colors and typography.", paletteName: (_name, fallback) => fallback,
  issueAt: (path, message) => path ? `${path}: ${message}` : message,
  invalidValue: "Enter a valid value.", invalidType: "Provide the required value in its expected format.", invalidId: "Use lowercase letters, numbers and hyphens; start with a letter and use at most 32 characters.",
  invalidColor: "Use a six-digit hexadecimal color.", invalidOverlay: "Use rgba(0, 0, 0, opacity), with opacity between 0 and 1.",
  invalidFontFamily: "Use a comma-separated list of font family names with balanced quotes.", invalidRadius: "Use a nonnegative value in px or rem.", radiusTooLarge: "Radius must be at most 32px or 2rem.",
  minimumLength: limit => `Use at least ${limit} characters.`, maximumLength: limit => `Use at most ${limit} characters.`, unknownKeys: keys => `Remove unrecognized properties: ${keys}.`,
  contrast: (foreground, background, ratio, minimum) => `${foreground} against ${background} is ${ratio}:1; requires ${minimum}:1.`,
};

export interface ThemeBuilderProps extends Omit<ComponentPropsWithoutRef<"section">, "onChange" | "defaultValue" | "children" | "title"> {
  /** Validated once on mount. Change the component key to replace the editing session. */
  defaultValue?: unknown;
  defaultMode?: ColorMode;
  disabled?: boolean;
  labels?: Partial<ThemeBuilderLabels>;
  colorLabels?: Partial<Record<keyof ModeColors, string>>;
  /** Translate schema diagnostics without changing the token validation rules. */
  formatIssue?: (issue: ThemeBuilderIssue) => string;
  /** Receives a fresh validated snapshot after a valid edit, import or palette change. */
  onValidChange?: (brand: Brand) => void;
  writeText?: (text: string) => Promise<void>;
}

const initialOpen = { identity: true, surfaces: false, actions: true, states: false, charts: false, overlay: false, typography: false };
type SectionId = keyof typeof initialOpen;
const maxImportBytes = 128 * 1024;
type ImportError = { kind: "json" | "too-large" } | { kind: "issues"; issues: readonly ThemeBuilderIssue[] };
type Notice = { kind: "imported" | "download-error" } | { kind: "downloaded"; filename: string };

export function ThemeBuilder({ defaultValue, defaultMode = "light", disabled = false, labels: overrides, colorLabels: roleOverrides, formatIssue, onValidChange, writeText, className, dir: suppliedDir, "aria-labelledby": labelledBy, ...props }: ThemeBuilderProps) {
  const labels = useComponentLabels("themeBuilder", defaultLabels, overrides);
  const colorLabels = useComponentLabels("themeBuilderColors", defaultColorLabels, roleOverrides);
  const { formatNumber } = useLocaleFormatters();
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const [initial] = useState(() => validateBrand(defaultValue === undefined ? { ...themes.neutral, id: "custom-brand", name: labels.defaultName, description: labels.defaultDescription } : defaultValue));
  const [draft, setDraft] = useState<Brand>(initial);
  const [lastValid, setLastValid] = useState<Brand>(initial);
  const [mode, setMode] = useState<ColorMode>(defaultMode);
  const [palette, setPalette] = useState<ThemeName>("neutral");
  const [open, setOpen] = useState(initialOpen);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState<ImportError | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [focusPath, setFocusPath] = useState<string | null>(null);
  const root = useRef<HTMLElement>(null);
  const diagnostics = useRef<HTMLDetailsElement>(null);
  const id = useId();
  const selectDirection: { dir?: "ltr" | "rtl" } = dir === "ltr" || dir === "rtl" ? { dir } : {};
  const inspection = useMemo(() => inspectBrand(draft), [draft]);
  const issues = inspection.success ? [] : inspection.issues;
  const valid = inspection.success;
  const previewBrand = inspection.success ? inspection.brand : lastValid;
  const exports = useMemo(() => brandExports(lastValid), [lastValid]);
  function describeIssue(issue: ThemeBuilderIssue) {
    const custom = formatIssue?.(issue);
    if (custom?.trim()) return custom;
    const paths: Record<string, string> = { name: labels.name, id: labels.id, description: labels.brandDescription, fontFamily: labels.fontFamily, headingFamily: labels.headingFamily, modes: labels.mode, radius: labels.typography, light: labels.light, dark: labels.dark, sm: labels.radiusSmall, md: labels.radiusMedium, lg: labels.radiusLarge, ...colorLabels };
    const parts = issue.path[0] === "modes" && issue.path.length > 1 ? issue.path.slice(1) : issue.path;
    const path = parts.map(part => paths[part] ?? part).join(" / ");
    let message: string;
    switch (issue.code) {
      case "contrast": message = labels.contrast(colorLabels[issue.foreground], colorLabels[issue.background], formatNumber(issue.ratio, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), formatNumber(issue.minimum)); break;
      case "minimum-length": message = labels.minimumLength(formatNumber(issue.limit)); break;
      case "maximum-length": message = labels.maximumLength(formatNumber(issue.limit)); break;
      case "unknown-keys": message = labels.unknownKeys(issue.keys.join(", ")); break;
      case "invalid-type": message = labels.invalidType; break;
      case "id": message = labels.invalidId; break;
      case "color": message = labels.invalidColor; break;
      case "overlay": message = labels.invalidOverlay; break;
      case "font-family": message = labels.invalidFontFamily; break;
      case "radius-format": message = labels.invalidRadius; break;
      case "radius-range": message = labels.radiusTooLarge; break;
      default: message = labels.invalidValue;
    }
    return labels.issueAt(path, message);
  }
  const importErrors = importError?.kind === "issues" ? importError.issues.map(describeIssue) : importError ? [importError.kind === "json" ? labels.importInvalid : labels.importTooLarge] : [];
  const noticeText = notice?.kind === "downloaded" ? labels.downloaded(notice.filename) : notice?.kind === "imported" ? labels.imported : notice ? labels.downloadError : "";
  const fieldId = (path: string) => `${id}-${path}`;
  function errorFor(path: string) {
    const related = issues.filter(issue => issue.path.join(".") === path);
    if (!related[0]) return undefined;
    if (related.length === 1) return describeIssue(related[0]);
    // A single color can fail several checks. Keep every comparison in the
    // diagnostics and provide a direct route there from the narrow field.
    return <a className="pk-theme-builder-issue-link" href={`#${id}-issues`} onClick={event => {
      event.preventDefault();
      if (!diagnostics.current) return;
      diagnostics.current.open = true;
      diagnostics.current.querySelector("summary")?.focus();
    }}>{labels.invalidSummary(related.length, formatNumber(related.length))}</a>;
  }

  useEffect(() => {
    if (!focusPath) return;
    root.current?.ownerDocument.getElementById(fieldId(focusPath))?.focus();
    setFocusPath(null);
  }, [focusPath, id, mode, open]);

  function update(next: Brand) {
    if (disabled) return;
    setDraft(next);
    setNotice(null);
    const result = inspectBrand(next);
    if (result.success) {
      setLastValid(result.brand);
      onValidChange?.(validateBrand(result.brand));
    }
  }

  function focusIssue(issue: ThemeBuilderIssue) {
    const path = issue.path.join(".");
    if (issue.path[0] === "modes") {
      const issueMode = issue.path[1];
      if (issueMode === "light" || issueMode === "dark") setMode(issueMode);
      const group = themeColorGroups.find(group => group.roles.some(role => role === issue.path[2]));
      if (group) setOpen(current => ({ ...current, [group.id]: true }));
    } else setOpen(current => ({ ...current, [issue.path[0] === "radius" || issue.path[0]?.endsWith("Family") ? "typography" : "identity"]: true }));
    setFocusPath(path);
  }

  function importBrand() {
    if (disabled) return;
    setNotice(null);
    if (new TextEncoder().encode(importText).byteLength > maxImportBytes) { setImportError({ kind: "too-large" }); return; }
    let parsed: unknown;
    try { parsed = JSON.parse(importText); } catch { setImportError({ kind: "json" }); return; }
    const result = inspectBrand(parsed);
    if (!result.success) { setImportError({ kind: "issues", issues: result.issues }); return; }
    update(result.brand);
    setImportError(null);
    setNotice({ kind: "imported" });
  }

  function download(file: ThemeBuilderExport) {
    if (!valid || disabled) return;
    let url: string | undefined;
    let anchor: HTMLAnchorElement | undefined;
    try {
      const document = root.current?.ownerDocument;
      if (!document) throw new Error("Document unavailable");
      url = URL.createObjectURL(new Blob([file.content], { type: `${file.mimeType};charset=utf-8` }));
      anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.filename;
      document.body.append(anchor);
      anchor.click();
      setNotice({ kind: "downloaded", filename: file.filename });
    } catch { setNotice({ kind: "download-error" }); }
    finally {
      anchor?.remove();
      if (url) { const createdUrl = url; setTimeout(() => URL.revokeObjectURL(createdUrl), 0); }
    }
  }

  function section(id: SectionId, title: string, children: ReactNode) {
    return <details className="pk-theme-builder-section" open={open[id]} onToggle={event => {
      const next = event.currentTarget.open;
      setOpen(current => current[id] === next ? current : { ...current, [id]: next });
    }}><summary>{title}<ChevronDownIcon size="sm" animation="static" /></summary><div className="pk-theme-builder-section-body">{children}</div></details>;
  }

  return <LocaleDirectionProvider dir={dir}><section {...props} ref={root} dir={dir} className={classes("pk-theme-builder", className)} aria-labelledby={labelledBy ?? `${id}-title`}>
    <header className="pk-theme-builder-heading"><h2 id={`${id}-title`}>{labels.title}</h2><p>{labels.description}</p></header>
    <div className="pk-theme-builder-workbench">
      <div className="pk-theme-builder-editor">
        {section("identity", labels.identity, <>
          <TextField id={fieldId("name")} label={labels.name} value={draft.name} disabled={disabled} error={errorFor("name")} onChange={event => update({ ...draft, name: event.target.value })} />
          <TextField id={fieldId("id")} label={labels.id} className="pk-theme-builder-literal" hint={labels.idHint} value={draft.id} disabled={disabled} error={errorFor("id")} autoCapitalize="none" spellCheck={false} onChange={event => update({ ...draft, id: event.target.value })} />
          <TextareaField id={fieldId("description")} label={labels.brandDescription} value={draft.description} disabled={disabled} error={errorFor("description")} rows={2} onChange={event => update({ ...draft, description: event.target.value })} />
        </>)}
        <div className="pk-theme-builder-palette">
          <SelectField label={labels.palette} value={palette} options={themeNames.map(name => ({ value: name, label: labels.paletteName(name, themes[name].name) }))} disabled={disabled} {...selectDirection} onValueChange={value => { const next = themeNames.find(name => name === value); if (next) setPalette(next); }} />
          <Button variant="outline" disabled={disabled} onClick={() => update({ ...draft, modes: validateBrand(themes[palette]).modes })}>{labels.applyPalette}</Button>
          <p>{labels.paletteHint}</p>
        </div>
        <SelectField label={labels.mode} value={mode} options={[{ value: "light", label: labels.light }, { value: "dark", label: labels.dark }]} {...selectDirection} onValueChange={value => { if (value === "light" || value === "dark") setMode(value); }} />
        {themeColorGroups.map(group => <div key={group.id}>{section(group.id, labels[group.id], group.roles.map(role => {
          const path = `modes.${mode}.${role}`;
          const color = draft.modes[mode][role];
          const safeColor = /^#[0-9a-f]{6}$/i.test(color) ? color : lastValid.modes[mode][role];
          const swatch = role === "overlay" ? undefined : <input className="pk-theme-builder-swatch" type="color" aria-label={labels.chooseColor(colorLabels[role])} value={safeColor} disabled={disabled} onChange={event => update({ ...draft, modes: { ...draft.modes, [mode]: { ...draft.modes[mode], [role]: event.target.value } } })} />;
          return <div className="pk-theme-builder-color" key={role}>
            <TextField id={fieldId(path)} label={colorLabels[role]} value={color} disabled={disabled} error={errorFor(path)} startAdornment={swatch} autoCapitalize="none" spellCheck={false} onChange={event => update({ ...draft, modes: { ...draft.modes, [mode]: { ...draft.modes[mode], [role]: event.target.value } } })} />
          </div>;
        }))}</div>)}
        {section("typography", labels.typography, <>
          <TextField id={fieldId("fontFamily")} label={labels.fontFamily} hint={labels.fontHint} value={draft.fontFamily} disabled={disabled} error={errorFor("fontFamily")} onChange={event => update({ ...draft, fontFamily: event.target.value })} />
          <TextField id={fieldId("headingFamily")} label={labels.headingFamily} value={draft.headingFamily} disabled={disabled} error={errorFor("headingFamily")} onChange={event => update({ ...draft, headingFamily: event.target.value })} />
          <div className="pk-theme-builder-radii">{(["sm", "md", "lg"] as const).map((size, index) => <TextField key={size} id={fieldId(`radius.${size}`)} label={[labels.radiusSmall, labels.radiusMedium, labels.radiusLarge][index]} value={draft.radius[size]} disabled={disabled} error={errorFor(`radius.${size}`)} onChange={event => update({ ...draft, radius: { ...draft.radius, [size]: event.target.value } })} />)}</div>
          <p className="pk-theme-builder-hint">{labels.radiusHint}</p>
        </>)}
      </div>
      <div className="pk-theme-builder-preview-column">
        <div className="pk-theme-builder-preview-heading"><h3>{labels.preview}</h3><p>{labels.previewHint}</p></div>
        <ThemeSpecimen brand={previewBrand} mode={mode} labels={labels} colorLabels={colorLabels} dir={dir} />
        <p role="status" className="pk-theme-builder-validation" data-valid={valid}>{valid ? labels.valid : labels.previewStale}</p>
        {!valid ? <details ref={diagnostics} id={`${id}-issues`} className="pk-theme-builder-issues" open><summary>{labels.invalidSummary(issues.length, formatNumber(issues.length))}<ChevronDownIcon size="sm" animation="static" /></summary><ul aria-label={labels.issues}>{issues.map((issue, index) => <li key={`${issue.path.join(".")}-${index}`}><a href={`#${fieldId(issue.path.join("."))}`} onClick={event => { event.preventDefault(); focusIssue(issue); }}>{describeIssue(issue)}</a></li>)}</ul></details> : null}
      </div>
    </div>
    <section className="pk-theme-builder-export" aria-labelledby={`${id}-export`}>
      <header className="pk-theme-builder-heading"><h3 id={`${id}-export`}>{labels.export}</h3><p>{labels.exportHint}</p></header>
      <div className="pk-theme-builder-export-actions">
        <CopyAction text={valid ? exports.json.content : ""} disabled={!valid || disabled} {...(writeText ? { writeText } : {})} copyingMessage={labels.copying} copiedMessage={labels.copied} errorMessage={labels.copyError}>{labels.copyJson}</CopyAction>
        <Button variant="outline" disabled={!valid || disabled} onClick={() => download(exports.json)}>{labels.downloadJson}</Button>
        <CopyAction text={valid ? exports.css.content : ""} disabled={!valid || disabled} {...(writeText ? { writeText } : {})} copyingMessage={labels.copying} copiedMessage={labels.copied} errorMessage={labels.copyError}>{labels.copyCss}</CopyAction>
        <Button variant="outline" disabled={!valid || disabled} onClick={() => download(exports.css)}>{labels.downloadCss}</Button>
      </div>
      {!valid ? <p className="pk-theme-builder-hint">{labels.exportUnavailable}</p> : <details className="pk-theme-builder-section"><summary>{labels.showOutput}<ChevronDownIcon size="sm" animation="static" /></summary><div className="pk-theme-builder-section-body"><TextareaField label={labels.jsonOutput} className="pk-theme-builder-literal" readOnly rows={8} value={exports.json.content} /><TextareaField label={labels.cssOutput} className="pk-theme-builder-literal" readOnly rows={8} value={exports.css.content} /></div></details>}
    </section>
    <details className="pk-theme-builder-section"><summary>{labels.import}<ChevronDownIcon size="sm" animation="static" /></summary><div className="pk-theme-builder-section-body">
      <TextareaField label={labels.importInput} className="pk-theme-builder-literal" hint={labels.importHint} value={importText} disabled={disabled} rows={6} maxLength={maxImportBytes} onChange={event => { setImportText(event.target.value); setImportError(null); }} aria-describedby={importErrors.length ? `${id}-import-errors` : undefined} aria-invalid={importErrors.length > 0 || undefined} />
      {importErrors.length ? <ul className="pk-theme-builder-import-errors" id={`${id}-import-errors`} role="alert">{importErrors.map((error, index) => <li key={index}>{error}</li>)}</ul> : null}
      <Button disabled={disabled || !importText.trim()} onClick={importBrand}>{labels.importAction}</Button>
    </div></details>
    <p className="pk-theme-builder-notice" role="status">{noticeText}</p>
  </section></LocaleDirectionProvider>;
}

function ThemeSpecimen({ brand, mode, labels, colorLabels, dir }: { brand: Brand; mode: ColorMode; labels: ThemeBuilderLabels; colorLabels: Record<keyof ModeColors, string>; dir: string | undefined }) {
  const { formatNumber } = useLocaleFormatters();
  const [project, setProject] = useState(labels.previewNameValue);
  const [updates, setUpdates] = useState(true);
  const [saved, setSaved] = useState(false);
  return <section className="pk-theme-builder-specimen" aria-label={labels.preview} data-mode={mode} data-brand-id={brand.id} dir={dir} style={brandPreviewStyle(brand, mode)}>
    <header><h4>{brand.name}</h4><p>{brand.description}</p></header>
    <TextField label={labels.previewName} value={project} onChange={event => { setProject(event.target.value); setSaved(false); }} />
    <Switch label={labels.previewSwitch} checked={updates} onCheckedChange={value => { setUpdates(value); setSaved(false); }} />
    <div className="pk-theme-builder-preview-actions"><Button onClick={() => setSaved(true)}>{labels.previewAction}</Button><Button variant="outline" onClick={() => { setProject(labels.previewNameValue); setUpdates(true); setSaved(false); }}>{labels.previewSecondary}</Button></div>
    <p className="pk-theme-builder-preview-notice" role="status">{saved ? labels.previewActionDone : ""}</p>
    <div className="pk-theme-builder-statuses"><Badge tone="success">{labels.previewSuccess}</Badge><Badge tone="warning">{labels.previewWarning}</Badge><Badge tone="danger">{labels.previewError}</Badge></div>
    <Progress label={labels.previewProgress} value={60} valueText={formatNumber(0.6, { style: "percent" })} />
    <ul className="pk-theme-builder-chart-palette" aria-label={labels.previewChart}>{([1, 2, 3, 4, 5, 6] as const).map(number => <li key={number}><span className="pk-theme-builder-chart-color" style={{ background: `var(--pk-chart-series-${number})` } as CSSProperties} /><span>{colorLabels[`chart-series-${number}`]}</span></li>)}</ul>
  </section>;
}
