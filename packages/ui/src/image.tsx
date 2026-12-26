"use client";

import { forwardRef, useCallback, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type ForwardedRef, type ReactNode } from "react";
import { IconButton } from "./icon-button.js";
import { classes } from "./classes.js";
import { Spinner } from "./feedback.js";
import { FileTextIcon, RotateCcwIcon } from "./icons.js";
import { LocaleDirectionProvider, useComponentLabels, useLocaleDirection } from "./localization.js";

export interface ImageLabels { unavailable: string; retry: string }
declare module "./localization.js" { interface KitMessageCatalog { image: ImageLabels } }
const imageLabels: ImageLabels = { unavailable: "Image unavailable", retry: "Retry image" };

export interface ImageProps extends Omit<ComponentPropsWithoutRef<"img">, "src" | "alt" | "children"> {
  src: string;
  alt: string;
  /** Content ratio; the frame keeps this space during loading and errors. */
  aspectRatio?: number;
  fit?: "cover" | "contain";
  fallback?: ReactNode;
  retryLabel?: string;
  /** Set false for decorative previews whose parent already provides recovery. */
  retryable?: boolean;
  onRetry?: () => void;
}

function ImageFrame({ src, alt, aspectRatio = 4 / 3, fit = "cover", fallback, retryLabel, retryable = true, onRetry, className, style, onLoad, onError, loading = "lazy", forwardedRef, ...props }: ImageProps & { forwardedRef: ForwardedRef<HTMLImageElement> }) {
  const labels = useComponentLabels("image", imageLabels);
  const dir = useLocaleDirection();
  const [state, setState] = useState<"loading" | "loaded" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [source, setSource] = useState(src);
  const frame = useRef<HTMLDivElement>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const recoverFocus = useRef(false);
  const setRetry = useCallback((node: HTMLButtonElement | null) => {
    if (!node && retry.current === retry.current?.ownerDocument.activeElement) recoverFocus.current = true;
    retry.current = node;
  }, []);
  useLayoutEffect(() => {
    if (!recoverFocus.current) return;
    recoverFocus.current = false;
    frame.current?.focus({ preventScroll: true });
  });
  // Reset before painting a replacement source while retaining the frame and
  // its focus target when a host replaces a failed URL during retry.
  if (source !== src) { setSource(src); setState("loading"); setAttempt(0); }
  if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) throw new RangeError("aspectRatio must be positive.");
  return <LocaleDirectionProvider dir={props.dir}><div ref={frame} tabIndex={-1} dir={props.dir ?? dir} className={classes("pk-image", className)} style={{ aspectRatio, ...style }} data-state={state} data-fit={fit} aria-busy={state === "loading" || undefined}>
    <img {...props} key={`${src}:${attempt}`} ref={node => {
      // A cached image can finish before hydration attaches load listeners.
      if (node?.complete && node.currentSrc) setState(node.naturalWidth > 0 ? "loaded" : "error");
      if (typeof forwardedRef === "function") return forwardedRef(node);
      if (forwardedRef) forwardedRef.current = node;
    }} src={src} alt={alt} loading={loading} className="pk-image-content" onLoad={event => { if (retry.current === event.currentTarget.ownerDocument.activeElement) frame.current?.focus(); setState("loaded"); onLoad?.(event); }} onError={event => { setState("error"); onError?.(event); }} />
    {state === "loading" ? <span className="pk-image-loading" aria-hidden="true"><Spinner size="sm" /></span> : null}
    {state === "error" || (attempt > 0 && state === "loading") ? <div className="pk-image-fallback">
      <span role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={!alt || undefined}><FileTextIcon aria-hidden="true" /><span>{fallback === undefined ? labels.unavailable : fallback}</span></span>
      {retryable ? <IconButton ref={setRetry} label={retryLabel ?? labels.retry} variant="outline" aria-disabled={state === "loading" || undefined} onClick={() => { if (state === "loading") return; frame.current?.focus(); setState("loading"); setAttempt(value => value + 1); onRetry?.(); }}><RotateCcwIcon size="sm" /></IconButton> : null}
    </div> : null}
  </div></LocaleDirectionProvider>;
}

export const Image = forwardRef<HTMLImageElement, ImageProps>(function Image(props, ref) {
  return <ImageFrame {...props} forwardedRef={ref} />;
});

export interface ThumbnailProps extends Omit<ImageProps, "aspectRatio"> { size?: "sm" | "md" | "lg" }
export const Thumbnail = forwardRef<HTMLImageElement, ThumbnailProps>(function Thumbnail({ size = "md", className, retryable = false, fallback = null, ...props }, ref) {
  return <Image {...props} ref={ref} aspectRatio={1} retryable={retryable} fallback={fallback} className={classes("pk-thumbnail", `pk-thumbnail-${size}`, className)} />;
});
