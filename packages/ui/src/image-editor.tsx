"use client";

import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { Button } from "./button.js";
import { ArrowLeftRightIcon, ArrowUpDownIcon, CheckIcon, LayoutGridIcon, RotateCcwIcon, UploadIcon } from "./icons.js";
import { CameraIcon } from "./icons-technology.js";
import { formatFileSize } from "./formatting-utils.js";
import { ImageCropError, imageCropIssueMessage, type ImageCropIssue, drawImageCrop, exportImageCrop, imageCropGeometry, type ImageCropSettings, type ImageOutputConstraints } from "./image-editor-model.js";

import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection, type KitDirection } from "./localization.js";

export * from "./image-editor-model.js";
export interface ImageEditorLabels {
  title: (kind: "avatar" | "logo" | "image") => string; description: string;
  choose: string; replace: string; browse: string; opening: string; retry: string; save: string;
  fileHint: (maximumBytes: number, locale: string) => string;
  square: string; landscape: string; wide: string; portrait: string; customRatio: string; sourceImage: string;
  preview: string; previewLabel: string; previewHelp: string; adjust: string; aspectRatio: string; zoom: string;
  position: string; horizontal: string; vertical: string; rotate: string; reset: string;
  guides: string; savedOutput: string; exportSize: string; outputLimit: string;
  selectedSource: (width: number, height: number, bytes: number | null, locale: string) => string;
  sourceDimensions: (width: number, height: number, locale: string) => string;
  outputDimensions: (width: number, height: number, locale: string) => string;
  maximumDimensions: (width: number, height: number, locale: string) => string;
  ready: (width: number, height: number, locale: string) => string;
  outputHint: (format: string) => string; zoomValue: (value: number, locale: string) => string;
  percent: (value: number, locale: string) => string; rotation: (degrees: number, locale: string) => string;
  sourceFile: string; sourceUrl: string; sourcePixels: string; openFailed: string; geometryFailed: string; saveFailed: string;
  issue: (issue: ImageCropIssue, locale: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { imageEditor: ImageEditorLabels } }
const dimensions = (width: number, height: number, locale: string) => `${new Intl.NumberFormat(locale, { useGrouping: false }).format(width)} × ${new Intl.NumberFormat(locale, { useGrouping: false }).format(height)}`;
const defaultLabels: ImageEditorLabels = {
  title: kind => kind === "avatar" ? "Edit avatar" : kind === "logo" ? "Edit logo" : "Edit image", description: "Choose the crop. Save a copy when it looks right.",
  choose: "Choose image", replace: "Replace image", browse: "Browse files", opening: "Opening image…", retry: "Retry image", save: "Save image",
  fileHint: (bytes, locale) => `PNG, JPEG, WebP, GIF or AVIF · Up to ${formatFileSize(bytes, { locale })}`,
  square: "Square · 1:1", landscape: "Landscape · 4:3", wide: "Wide · 16:9", portrait: "Portrait · 3:4", customRatio: "Custom ratio", sourceImage: "Source image",
  preview: "Crop preview", previewLabel: "Cropped image preview", previewHelp: "Drag to reposition. Use the sliders for precise adjustments.", adjust: "Adjust crop", aspectRatio: "Aspect ratio", zoom: "Zoom",
  position: "Crop position", horizontal: "Horizontal position", vertical: "Vertical position", rotate: "Rotate 90°", reset: "Reset crop",
  guides: "Guides", savedOutput: "Saved output", exportSize: "Export size", outputLimit: "Output limit",
  selectedSource: (width, height, bytes, locale) => `${dimensions(width, height, locale)} pixels${bytes === null ? "" : ` · ${formatFileSize(bytes, { locale })}`}`,
  sourceDimensions: (width, height, locale) => `${dimensions(width, height, locale)} source`, outputDimensions: (width, height, locale) => `${dimensions(width, height, locale)} pixels`,
  maximumDimensions: (width, height, locale) => `Up to ${dimensions(width, height, locale)} pixels`, ready: (width, height, locale) => `Image ready: ${dimensions(width, height, locale)} pixels.`,
  outputHint: format => `${format} · Original image stays unchanged`, zoomValue: (value, locale) => `${new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value)}×`,
  percent: (value, locale) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(value),
  rotation: (degrees, locale) => `Rotation: ${new Intl.NumberFormat(locale).format(degrees)}°.`,
  sourceFile: "Choose a supported image within the upload size limit.", sourceUrl: "Use an HTTP image URL, image data URL, or local image file.",
  sourcePixels: "The image dimensions exceed the source limit.", openFailed: "The image could not be opened. Choose another file or retry.",
  geometryFailed: "The crop dimensions are invalid.", saveFailed: "The image could not be saved. Try again.", issue: imageCropIssueMessage,
};
type ExportError = { kind: "issue"; issue: ImageCropIssue } | { kind: "host"; message: string } | { kind: "fallback" };
export interface ImageEditorProps {
  source?: Blob | string | null;
  /** Called when selecting a local file. A source may also be supplied by the host. */
  onSourceChange?: (file: File) => void;
  onExport: (result: { blob: Blob; width: number; height: number }, context: { signal: AbortSignal }) => void | Promise<void>;
  constraints?: ImageOutputConstraints;
  aspectRatios?: readonly { label: string; value: number; shortLabel?: string }[];
  defaultAspectRatio?: number;
  kind?: "avatar" | "logo" | "image";
  maxSourceBytes?: number;
  maxSourcePixels?: number;
  outputType?: "image/png" | "image/jpeg" | "image/webp";
  quality?: number;
  /** Change when switching users or upload destinations. */
  contextKey?: string;
  className?: string;
  locale?: string;
  dir?: KitDirection;
  labels?: Partial<ImageEditorLabels>;
}
const defaultConstraints: ImageOutputConstraints = { maxWidth: 1024, maxHeight: 1024, maxPixels: 1_048_576 };

export function ImageEditor({ source = null, onSourceChange, onExport, constraints = defaultConstraints, aspectRatios, defaultAspectRatio = 1, kind = "image", maxSourceBytes = 20 * 1024 * 1024, maxSourcePixels = 40_000_000, outputType = "image/png", quality = 0.9, contextKey = "image-editor", className, locale: suppliedLocale, dir: suppliedDirection, labels: overrides }: ImageEditorProps) {
  const configuration = useLocale();
  const inheritedDirection = useLocaleDirection();
  const locale = suppliedLocale ?? configuration.locale;
  const dir = suppliedDirection ?? inheritedDirection;
  const labels = useComponentLabels("imageEditor", defaultLabels, overrides);
  const issueMessage = (issue: ImageCropIssue) => labels.issue(issue, locale).trim() || imageCropIssueMessage(issue);
  const [localFile, setLocalFile] = useState<{ file: File; source: ImageEditorProps["source"]; context: string } | null>(null);
  const actualSource = localFile?.source === source && localFile.context === contextKey ? localFile.file : source;
  const [decoded, setDecoded] = useState<{ image: HTMLImageElement; source: Blob | string; context: string } | null>(null);
  // Source/context changes invalidate pixels during render, before effects run.
  const loaded = decoded?.source === actualSource && decoded.context === contextKey ? decoded.image : null;
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<"sourceFile" | "sourceUrl" | "sourcePixels" | "openFailed" | null>(null);
  const [retry, setRetry] = useState(0);
  const [settings, setSettings] = useState<ImageCropSettings>({ rotation: 0, zoom: 1, positionX: 0.5, positionY: 0.5, aspectRatio: defaultAspectRatio });
  const [exportError, setExportError] = useState<ExportError | null>(null);
  const [notice, setNotice] = useState<{ width: number; height: number } | null>(null);
  const [pending, setPending] = useState(false);
  const [guides, setGuides] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const operation = useRef<AbortController | null>(null);
  const currentSource = useRef(actualSource); currentSource.current = actualSource;
  const currentSourceProp = useRef(source); currentSourceProp.current = source;
  const currentContext = useRef(contextKey); currentContext.current = contextKey;
  const sourceVersion = useRef(0);
  const drag = useRef<{ id: number; x: number; y: number; positionX: number; positionY: number } | null>(null);
  const headingId = useId(), helpId = useId(), errorId = useId();
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLocalFile(null); setNotice(null);
    return () => { operation.current?.abort(); operation.current = null; };
  }, [contextKey]);
  useEffect(() => {
    const version = ++sourceVersion.current;
    operation.current?.abort(); operation.current = null;
    setPending(false); setDecoded(null); setLoadError(null); setExportError(null); setNotice(null);
    setSettings({ rotation: 0, zoom: 1, positionX: 0.5, positionY: 0.5, aspectRatio: defaultAspectRatio });
    if (!actualSource) { setLoading(false); return; }
    if (actualSource instanceof Blob && (actualSource.size > maxSourceBytes || !/^image\/(png|jpe?g|webp|gif|avif)$/i.test(actualSource.type))) {
      setLoadError("sourceFile"); setLoading(false); return;
    }
    if (typeof actualSource === "string" && !/^(https?:|blob:|data:image\/(?:png|jpeg|webp|gif|avif);)/i.test(actualSource)) {
      setLoadError("sourceUrl"); setLoading(false); return;
    }
    const objectUrl = actualSource instanceof Blob ? URL.createObjectURL(actualSource) : null;
    const image = new window.Image();
    image.crossOrigin = "anonymous";
    setLoading(true);
    image.onload = () => {
      if (sourceVersion.current !== version) return;
      if (image.naturalWidth * image.naturalHeight > maxSourcePixels || !image.naturalWidth || !image.naturalHeight) setLoadError("sourcePixels");
      else setDecoded({ image, source: actualSource, context: contextKey });
      setLoading(false);
    };
    image.onerror = () => { if (sourceVersion.current === version) { setLoadError("openFailed"); setLoading(false); } };
    image.src = objectUrl ?? String(actualSource);
    return () => {
      sourceVersion.current++;
      image.onload = null; image.onerror = null; image.src = "";
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [actualSource, contextKey, retry, maxSourceBytes, maxSourcePixels, defaultAspectRatio]);

  let geometryError = "";
  let geometry: ReturnType<typeof imageCropGeometry> | null = null;
  try { if (loaded) geometry = imageCropGeometry(loaded.naturalWidth, loaded.naturalHeight, settings, constraints); }
  catch (caught) { geometryError = caught instanceof ImageCropError ? issueMessage(caught.issue) : labels.geometryFailed.trim() || defaultLabels.geometryFailed; }
  useEffect(() => {
    if (!loaded || !canvas.current) return;
    try { drawImageCrop(canvas.current, loaded, loaded.naturalWidth, loaded.naturalHeight, settings, { maxWidth: 768, maxHeight: 768, maxPixels: 589_824 }); }
    catch { /* A validation message is rendered beside the crop controls. */ }
  }, [loaded, settings]);

  function adjust(patch: Partial<ImageCropSettings>) { setSettings(current => ({ ...current, ...patch })); setExportError(null); setNotice(null); }
  function move(event: PointerEvent<HTMLCanvasElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId || !geometry || pending) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const travelX = geometry.rotatedWidth - geometry.cropWidth, travelY = geometry.rotatedHeight - geometry.cropHeight;
    const clamp = (value: number) => Math.max(0, Math.min(1, value));
    adjust({ positionX: travelX ? clamp(start.positionX - (event.clientX - start.x) / bounds.width * geometry.cropWidth / travelX) : 0.5, positionY: travelY ? clamp(start.positionY - (event.clientY - start.y) / bounds.height * geometry.cropHeight / travelY) : 0.5 });
  }
  async function save() {
    if (!loaded || !geometry || operation.current) return;
    const controller = new AbortController(); operation.current = controller;
    const snapshot = actualSource, sourceProp = source, key = contextKey;
    setPending(true); setExportError(null); setNotice(null);
    try {
      const result = await exportImageCrop(loaded, settings, constraints, outputType, quality);
      if (controller.signal.aborted || currentSource.current !== snapshot || currentSourceProp.current !== sourceProp || currentContext.current !== key) return;
      await onExport(result, { signal: controller.signal });
      if (!controller.signal.aborted && operation.current === controller && currentSource.current === snapshot && currentSourceProp.current === sourceProp && currentContext.current === key) setNotice({ width: result.width, height: result.height });
    } catch (caught) {
      if (!controller.signal.aborted && operation.current === controller && currentSource.current === snapshot && currentSourceProp.current === sourceProp && currentContext.current === key) setExportError(caught instanceof ImageCropError ? { kind: "issue", issue: caught.issue } : caught instanceof Error && caught.message.trim() ? { kind: "host", message: caught.message } : { kind: "fallback" });
    } finally { if (operation.current === controller) { operation.current = null; setPending(false); } }
  }
  const combinedError = (loadError ? labels[loadError].trim() || defaultLabels[loadError] : "") || geometryError || (exportError?.kind === "issue" ? issueMessage(exportError.issue) : exportError?.kind === "host" ? exportError.message : exportError ? labels.saveFailed.trim() || defaultLabels.saveFailed : "");
  const ratios = [...(aspectRatios ?? [{ label: labels.square, shortLabel: "1:1", value: 1 }, { label: labels.landscape, shortLabel: "4:3", value: 4 / 3 }, { label: labels.wide, shortLabel: "16:9", value: 16 / 9 }, { label: labels.portrait, shortLabel: "3:4", value: 3 / 4 }])];
  if (!ratios.some(item => item.value === settings.aspectRatio)) ratios.unshift({ label: labels.customRatio, value: settings.aspectRatio });
  const sourceName = typeof File !== "undefined" && actualSource instanceof File ? actualSource.name : labels.sourceImage;
  const formatName = outputType.replace("image/", "").toUpperCase();
  const outputActions = <footer className="pk-image-editor-footer"><div className="pk-image-editor-output"><span>{notice ? labels.savedOutput : loaded ? labels.exportSize : labels.outputLimit}</span><strong>{geometry ? labels.outputDimensions(geometry.outputWidth, geometry.outputHeight, locale) : labels.maximumDimensions(constraints.maxWidth ?? 1024, constraints.maxHeight ?? 1024, locale)}</strong><span>{labels.outputHint(formatName)}</span></div><Button startIcon={notice ? <CheckIcon /> : <UploadIcon />} disabled={!loaded || !!geometryError} loading={pending} aria-describedby={combinedError ? errorId : undefined} onClick={() => void save()}>{labels.save}</Button></footer>;

  return <LocaleDirectionProvider dir={dir}><section dir={dir} className={`pk-image-editor ${className ?? ""}`} data-kind={kind} data-loaded={!!loaded || undefined} aria-labelledby={headingId}>
    <header className="pk-image-editor-header"><span className="pk-image-editor-symbol" aria-hidden="true"><CameraIcon /></span><div><h2 id={headingId}>{labels.title(kind)}</h2><p>{labels.description}</p></div><span className="pk-image-editor-format">{formatName}</span></header>
    <div className="pk-image-editor-body">
    <label className="pk-image-editor-file"><input ref={fileInput} type="file" aria-label={labels.choose} accept="image/png,image/jpeg,image/webp,image/gif,image/avif" disabled={pending} aria-invalid={!!loadError || undefined} aria-describedby={loadError ? errorId : undefined} onChange={event => {
      const file = event.currentTarget.files?.[0]; if (!file) return;
      setLocalFile({ file, source, context: contextKey }); onSourceChange?.(file); event.currentTarget.value = "";
    }} /><span className="pk-image-editor-upload-icon" aria-hidden="true"><UploadIcon /></span><span className="pk-image-editor-file-copy"><strong title={loaded ? sourceName : undefined}>{loaded ? sourceName : labels.choose}</strong><span>{loaded ? labels.selectedSource(loaded.naturalWidth, loaded.naturalHeight, actualSource instanceof Blob ? actualSource.size : null, locale) : labels.fileHint(maxSourceBytes, locale)}</span></span><span className="pk-image-editor-browse" aria-hidden="true">{loaded ? labels.replace : labels.browse}</span></label>
    {loading && <p className="pk-image-editor-loading" role="status">{labels.opening}</p>}
    {loaded && <div className="pk-image-editor-layout">
      <figure className="pk-image-editor-stage"><div className="pk-image-editor-stage-heading"><strong>{labels.preview}</strong><Button size="sm" variant="ghost" startIcon={<LayoutGridIcon />} aria-pressed={guides} onClick={() => setGuides(value => !value)}>{labels.guides}</Button></div><div className="pk-image-editor-canvas-wrap"><div className="pk-image-editor-canvas-frame" style={{ width: `calc(var(--pk-image-editor-preview-size) * ${settings.aspectRatio})` }}><canvas ref={canvas} role="img" aria-label={labels.previewLabel} aria-describedby={helpId} onPointerDown={event => {
        if (pending || !geometry || event.button !== 0) return;
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, positionX: settings.positionX, positionY: settings.positionY };
        event.currentTarget.setPointerCapture(event.pointerId);
      }} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }} />{guides && <span className="pk-image-editor-guides" aria-hidden="true"><i /><i /><i /><i /></span>}</div></div>
        <figcaption><span id={helpId}>{labels.previewHelp}</span></figcaption>
      </figure>
      <div className="pk-image-editor-adjustments"><fieldset disabled={pending} className="pk-image-editor-controls" aria-describedby={geometryError ? errorId : undefined}><legend>{labels.adjust}</legend>
        <fieldset className="pk-image-editor-ratios"><legend>{labels.aspectRatio}</legend><div>{ratios.map(item => <label key={item.value} title={item.label}><input type="radio" name={`${headingId}-ratio`} aria-label={item.label} checked={settings.aspectRatio === item.value} onChange={() => adjust({ aspectRatio: item.value })} /><span className="pk-image-editor-ratio-shape" aria-hidden="true"><i style={{ width: `calc(var(--pk-space-6) * ${Math.min(1, item.value)})`, aspectRatio: item.value }} /></span><span>{item.shortLabel ?? item.label}</span></label>)}</div></fieldset>
        <label className="pk-image-editor-range"><span>{labels.zoom}<output aria-hidden="true">{labels.zoomValue(settings.zoom, locale)}</output></span><input aria-label={labels.zoom} aria-valuetext={labels.zoomValue(settings.zoom, locale)} type="range" min={1} max={8} step={0.1} value={settings.zoom} onChange={event => adjust({ zoom: Number(event.target.value) })} /></label>
        <div className="pk-image-editor-position" role="group" aria-label={labels.position}><label className="pk-image-editor-range"><span><ArrowLeftRightIcon aria-hidden="true" />{labels.horizontal}<output aria-hidden="true">{labels.percent(settings.positionX, locale)}</output></span><input aria-label={labels.horizontal} aria-valuetext={labels.percent(settings.positionX, locale)} type="range" min={0} max={1} step={0.01} value={settings.positionX} onChange={event => adjust({ positionX: Number(event.target.value) })} /></label>
        <label className="pk-image-editor-range"><span><ArrowUpDownIcon aria-hidden="true" />{labels.vertical}<output aria-hidden="true">{labels.percent(settings.positionY, locale)}</output></span><input aria-label={labels.vertical} aria-valuetext={labels.percent(settings.positionY, locale)} type="range" min={0} max={1} step={0.01} value={settings.positionY} onChange={event => adjust({ positionY: Number(event.target.value) })} /></label></div>
        <div className="pk-image-editor-transform"><div className="pk-image-editor-actions"><Button size="sm" variant="outline" startIcon={<RotateCcwIcon />} onClick={() => adjust({ rotation: ((settings.rotation + 90) % 360) as ImageCropSettings["rotation"] })}>{labels.rotate}</Button><Button size="sm" variant="ghost" onClick={() => adjust({ rotation: 0, zoom: 1, positionX: 0.5, positionY: 0.5, aspectRatio: defaultAspectRatio })}>{labels.reset}</Button></div><span>{labels.rotation(settings.rotation, locale)}</span></div>
      </fieldset>{outputActions}</div>
    </div>}
    {combinedError && <p id={errorId} role="alert">{combinedError}</p>}
    {loadError && actualSource && <Button variant="outline" onClick={() => setRetry(value => value + 1)}>{labels.retry}</Button>}
    </div>
    {!loaded && outputActions}
    <p className="pk-image-editor-status" role="status">{notice ? labels.ready(notice.width, notice.height, locale) : ""}</p>
  </section></LocaleDirectionProvider>;
}
