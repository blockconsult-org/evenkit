"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { Button } from "./button.js";
import { classes } from "./classes.js";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./dialog.js";
import { EmptyState, Spinner } from "./feedback.js";
import { IconButtonLink } from "./icon-button.js";
import { DownloadIcon, ExternalLinkIcon, FileTextIcon, RotateCcwIcon } from "./icons.js";
import { Image } from "./image.js";
import { mediaHref, mediaPreviewKind } from "./media-preview-utils.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection, type KitDirection } from "./localization.js";

export interface FilePreviewLabels {
  fileType: (mimeType: string) => string;
  region: (name: string) => string; status: (name: string) => string; text: (name: string) => string;
  open: string; openFile: (name: string) => string; download: string; downloadFile: (name: string) => string;
  expired: string; unsupported: string; unavailable: string;
  expiredDescription: string; unsupportedDescription: string; unavailableDescription: string;
  loading: string; loadingFile: (name: string) => string; imageUnavailable: string;
  retry: (name: string) => string; refresh: string; refreshFile: (name: string) => string;
  truncated: (limit: number, locale: string) => string;
  actionsBelow: string; actionsInPreview: string; requestAccess: string;
}
export interface FileLightboxLabels { close: string; title: string; description: string; removed: string; unavailable: string; chooseAnother: string; dismiss: string }
declare module "./localization.js" { interface KitMessageCatalog { filePreview: FilePreviewLabels; fileLightbox: FileLightboxLabels } }
const previewLabels: FilePreviewLabels = {
  fileType: mediaFileTypeLabel, region: name => `Preview of ${name}`, status: name => `Preview status for ${name}`, text: name => `Text content of ${name}`,
  open: "Open file in a new tab", openFile: name => `Open ${name} in a new tab`, download: "Download", downloadFile: name => `Download ${name}`,
  expired: "Preview expired", unsupported: "Preview not supported", unavailable: "Preview unavailable",
  expiredDescription: "Preview access has expired. Request a fresh preview to continue.", unsupportedDescription: "This file type has no inline preview.",
  unavailableDescription: "This preview is unavailable. The file may have moved or access may have changed.",
  loading: "Loading preview…", loadingFile: name => `Loading preview for ${name}…`, imageUnavailable: "Image unavailable. Open or download the file, or try again.",
  retry: name => `Retry preview of ${name}`, refresh: "Refresh preview", refreshFile: name => `Refresh preview of ${name}`,
  truncated: (limit, locale) => `Showing the first ${limit.toLocaleString(locale)} characters. Open or download the file to read the rest.`,
  actionsBelow: "Open or download the file below.", actionsInPreview: "Open the file preview for available actions.", requestAccess: "Ask the file owner for access or a download link.",
};
const lightboxLabels: FileLightboxLabels = { close: "Close file preview", title: "File preview", description: "File preview and download options.", removed: "This file is no longer in the current view.", unavailable: "File unavailable", chooseAnother: "Close this preview and choose another file.", dismiss: "Close preview" };

export type MediaPreview =
  | { status: "ready"; url: string }
  | { status: "ready"; text: string }
  | { status: "loading" | "expired" | "unavailable"; message?: string };

export interface MediaFile {
  /** Stable application identity, independent of the filename or signed URL. */
  id: string;
  name: string;
  mimeType: string;
  preview?: MediaPreview;
  /** Application-authorized destinations. Supply fresh URLs for each action. */
  openHref?: string;
  downloadHref?: string;
}

export interface FilePreviewProps {
  file: MediaFile;
  /** The application refreshes access and publishes a new preview state. */
  onRefresh?: (file: MediaFile) => void;
  /** Thumbnails are passive: the containing card supplies its preview action. */
  variant?: "default" | "thumbnail";
  showActions?: boolean;
  className?: string;
  labels?: Partial<FilePreviewLabels>;
  locale?: string;
  dir?: KitDirection;
}

const textLimit = 100_000;

const fileTypeLabels = new Map([
  ["image/png", "PNG image"], ["image/jpeg", "JPEG image"], ["image/webp", "WebP image"],
  ["image/avif", "AVIF image"], ["image/gif", "GIF image"], ["image/svg+xml", "SVG image"],
  ["text/plain", "Plain text"], ["text/html", "HTML document"], ["application/pdf", "PDF document"],
]);

/** Shared display labels for file metadata; preview support is a separate policy. */
export function mediaFileTypeLabel(mimeType: string) {
  return fileTypeLabels.get(mimeType.split(";", 1)[0]?.trim().toLowerCase() ?? "") ?? "File";
}

function FileActions({ file, labels }: { file: MediaFile; labels: FilePreviewLabels }) {
  const open = mediaHref(file.openHref);
  const download = mediaHref(file.downloadHref);
  if (!open && !download) return null;
  return <div className="pk-file-preview-actions">
    {open ? <IconButtonLink label={labels.open} href={open} target="_blank" rel="noopener noreferrer" size="sm" variant="ghost" aria-label={labels.openFile(file.name)}><ExternalLinkIcon size="sm" /></IconButtonLink> : null}
    {download ? <IconButtonLink label={labels.download} href={download} download={file.name} size="sm" variant="ghost" aria-label={labels.downloadFile(file.name)}><DownloadIcon size="sm" /></IconButtonLink> : null}
  </div>;
}

/** Images and escaped plain text only. Files are never fetched or embedded as documents. */
export function FilePreview({ file, onRefresh, variant = "default", showActions = true, className, labels: overrides, locale: suppliedLocale, dir }: FilePreviewProps) {
  const labels = useComponentLabels("filePreview", previewLabels, overrides);
  const configuration = useLocale();
  const locale = suppliedLocale ?? configuration.locale;
  const inheritedDirection = useLocaleDirection();
  const frame = useRef<HTMLElement | null>(null);
  const focused = useRef<HTMLElement | null>(null);
  const thumbnail = variant === "thumbnail";
  useLayoutEffect(() => {
    const previous = focused.current;
    const doc = frame.current?.ownerDocument;
    if (!thumbnail && previous && !previous.isConnected && doc && doc.activeElement === doc.body) frame.current?.focus({ preventScroll: true });
  });
  const kind = mediaPreviewKind(file.mimeType);
  const preview = file.preview;
  const url = preview?.status === "ready" && "url" in preview ? mediaHref(preview.url) : undefined;
  const text = preview?.status === "ready" && "text" in preview ? preview.text : undefined;
  const hasPreview = kind === "image" ? Boolean(url) : kind === "text" && text !== undefined;
  const state = preview?.status === "ready" ? hasPreview ? "ready" : "unavailable" : preview?.status ?? "unavailable";
  const hasActions = Boolean(mediaHref(file.openHref) || mediaHref(file.downloadHref));
  const typeLabel = labels.fileType(file.mimeType);
  const fallbackTitle = state === "expired" ? labels.expired : kind === "unsupported" ? labels.unsupported : labels.unavailable;
  const message = preview && "message" in preview && preview.message
    ? preview.message
    : state === "expired" ? labels.expiredDescription : kind === "unsupported" ? labels.unsupportedDescription : labels.unavailableDescription;
  function refresh() { frame.current?.focus({ preventScroll: true }); onRefresh?.(file); }
  return <LocaleDirectionProvider dir={dir}><section ref={frame} dir={dir ?? inheritedDirection} tabIndex={thumbnail ? undefined : -1} className={classes("pk-file-preview", className)} aria-label={labels.region(file.name)} data-state={state} data-variant={variant}
    onFocusCapture={event => { focused.current = event.target; }} onBlurCapture={event => {
      if (event.relatedTarget !== null) focused.current = null;
      else {
        const previous = focused.current;
        queueMicrotask(() => {
          if (focused.current === previous && previous?.isConnected && previous.ownerDocument.activeElement !== previous) focused.current = null;
        });
      }
    }}>
    {!thumbnail ? <div className="pk-file-preview-header"><span className="pk-file-preview-icon" aria-hidden="true"><FileTextIcon /></span><div><strong><bdi>{file.name}</bdi></strong><span>{typeLabel}</span></div></div> : null}
    <div className="pk-file-preview-stage" data-kind={kind}>
      {state === "loading" ? <div className="pk-file-preview-placeholder" role="status" tabIndex={thumbnail ? undefined : 0}><Spinner aria-hidden="true" /><span>{thumbnail ? labels.loading : preview?.status === "loading" && preview.message ? preview.message : labels.loadingFile(file.name)}</span></div>
        : state === "ready" && kind === "image" && url ? <Image key={`${file.id}:${url}`} src={url} alt={file.name} fit="contain" loading="eager" fallback={thumbnail || !showActions || !hasActions ? labels.unavailable : labels.imageUnavailable} retryable={!thumbnail} retryLabel={labels.retry(file.name)} {...(!thumbnail && onRefresh ? { onRetry: refresh } : {})} />
          : state === "ready" && kind === "text" && text !== undefined ? <div className="pk-file-preview-text"><pre dir="auto" tabIndex={thumbnail ? undefined : 0} role={thumbnail ? undefined : "region"} aria-label={thumbnail ? undefined : labels.text(file.name)}>{text.slice(0, thumbnail ? 240 : textLimit)}</pre>{!thumbnail && text.length > textLimit ? <p>{labels.truncated(textLimit, locale)}</p> : null}</div>
            : thumbnail ? <div className="pk-file-preview-summary"><FileTextIcon aria-hidden="true" /><strong>{typeLabel}</strong><span>{fallbackTitle}</span></div>
              : <EmptyState size="sm" tabIndex={0} role="region" aria-label={labels.status(file.name)} icon={<FileTextIcon />} title={fallbackTitle} description={<><p>{message}</p><p>{hasActions ? showActions ? labels.actionsBelow : labels.actionsInPreview : labels.requestAccess}</p></>} action={onRefresh && kind !== "unsupported" ? <Button size="sm" variant="outline" onClick={refresh} startIcon={<RotateCcwIcon />} aria-label={labels.refreshFile(file.name)}>{labels.refresh}</Button> : undefined} />}
    </div>
    {showActions && !thumbnail ? <FileActions file={file} labels={labels} /> : null}
  </section></LocaleDirectionProvider>;
}

export interface FileLightboxProps {
  file: MediaFile | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRefresh?: (file: MediaFile) => void;
  /** Focusable fallback when the original launcher is removed. */
  returnFocusRef?: RefObject<HTMLElement | null>;
  labels?: Partial<FileLightboxLabels>;
  dir?: KitDirection;
}

export function FileLightbox({ file, open, onOpenChange, onRefresh, returnFocusRef, labels: overrides, dir }: FileLightboxProps) {
  const labels = useComponentLabels("fileLightbox", lightboxLabels, overrides);
  const launcher = useRef<HTMLElement | null>(null);
  return <LocaleDirectionProvider dir={dir}><Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent size="lg" scroll="body" className="pk-file-lightbox" closeLabel={labels.close} onOpenAutoFocus={() => {
      launcher.current = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    }} onCloseAutoFocus={event => {
      for (const target of [launcher.current, returnFocusRef?.current]) {
        if (!target?.isConnected) continue;
        target.focus({ preventScroll: true });
        if (target.ownerDocument.activeElement === target) { event.preventDefault(); break; }
      }
    }}>
      <DialogHeader><DialogTitle><bdi>{file?.name ?? labels.title}</bdi></DialogTitle><DialogDescription>{file ? labels.description : labels.removed}</DialogDescription></DialogHeader>
      <DialogBody>{file ? <FilePreview file={file} {...(onRefresh ? { onRefresh } : {})} /> : <EmptyState size="sm" title={labels.unavailable} description={labels.chooseAnother} />}</DialogBody>
      <DialogFooter><DialogClose asChild><Button variant="outline">{labels.dismiss}</Button></DialogClose></DialogFooter>
    </DialogContent>
  </Dialog></LocaleDirectionProvider>;
}

export { mediaHref, mediaPreviewKind, mediaPreviewTypes } from "./media-preview-utils.js";
