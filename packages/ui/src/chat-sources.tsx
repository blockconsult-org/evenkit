"use client";

import { useId, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { Button } from "./button.js";
import { classes } from "./classes.js";
import { ExternalLinkIcon, EyeIcon, XIcon } from "./icons.js";
import { Popover, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "./overlays.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";
import { safeChatUrl } from "./rich-chat-urls.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js";

/** Applications supply citation data and decide whether a source is accessible. */
export interface ChatSource {
  id: string;
  title: string;
  href?: string;
  /** Plain text supplied by the application; the kit never fetches a source. */
  preview?: string;
  unavailable?: boolean;
}

export interface ChatSourcesLabels {
  sources: string;
  preview: string;
  unavailable: string;
  close: string;
  previewLabel?: (title: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { chatSources: ChatSourcesLabels } }

export interface ChatSourcesProps extends Omit<ComponentPropsWithoutRef<"section">, "children"> {
  sources: readonly ChatSource[];
  labels?: Partial<ChatSourcesLabels>;
}

const defaultLabels: ChatSourcesLabels = {
  sources: "Sources", preview: "Preview", unavailable: "Source unavailable", close: "Close preview",
};

function sourceDomain(href: string | undefined): string | undefined {
  if (!href || !/^https?:\/\//i.test(href)) return undefined;
  // Callers pass an already validated URL. Relative and mail links have no domain label.
  return new URL(href).hostname.replace(/^www\./, "");
}

function SourcePreview({ source, labels, available, dir, domain, number }: {
  source: ChatSource; labels: ChatSourcesLabels; available: boolean; dir: ChatSourcesProps["dir"]; domain: string | undefined; number: string;
}) {
  const previewLabel = labels.previewLabel?.(source.title) ?? `${labels.preview}: ${source.title}`;
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const excerpt = useRef<HTMLParagraphElement>(null);
  const restoringFocus = useRef(false);
  return <Popover open={open} onOpenChange={setOpen}>
    <Tooltip>
      <TooltipTrigger asChild onFocus={event => { if (restoringFocus.current) event.preventDefault(); }}>
        <PopoverTrigger asChild><Button className="pk-chat-source-preview-trigger" ref={trigger} size="sm" variant="ghost" shape="icon" aria-label={previewLabel}><EyeIcon size="sm" /></Button></PopoverTrigger>
      </TooltipTrigger>
      {/* Remove the hint's closing layer so Escape belongs to the open preview. */}
      {!open && <TooltipContent>{previewLabel}</TooltipContent>}
    </Tooltip>
    <PopoverContent className="pk-chat-source-preview" dir={dir} align="end" onOpenAutoFocus={event => {
      event.preventDefault();
      excerpt.current?.focus();
    }} onCloseAutoFocus={event => {
      // Restoring focus must not open a hint that consumes the enclosing chat's Escape.
      event.preventDefault();
      restoringFocus.current = true;
      trigger.current?.focus();
      restoringFocus.current = false;
    }}>
      <div className="pk-chat-source-preview-heading">
        <span className="pk-chat-source-number" aria-hidden="true">{number}</span><PopoverTitle>{source.title}</PopoverTitle>
        <Tooltip><TooltipTrigger asChild><PopoverClose asChild><Button size="sm" variant="ghost" shape="icon" aria-label={labels.close}><XIcon size="sm" /></Button></PopoverClose></TooltipTrigger>{open && <TooltipContent>{labels.close}</TooltipContent>}</Tooltip>
      </div>
      <PopoverDescription ref={excerpt} className="pk-chat-source-excerpt" tabIndex={0}>{source.preview}</PopoverDescription>
      {(domain || !available) && <div className="pk-chat-source-preview-footer"><small>{domain ? <bdi>{domain}</bdi> : labels.unavailable}</small></div>}
    </PopoverContent>
  </Popover>;
}

/** A numbered source list with keyboard-accessible links and optional previews. */
export function ChatSources({ sources, labels: customLabels, className, dir: suppliedDirection, ...props }: ChatSourcesProps) {
  const headingId = useId();
  const messages = useComponentLabels("chatSources", defaultLabels, customLabels);
  const labels = { ...messages, previewLabel: customLabels?.previewLabel ?? (customLabels?.preview !== undefined
    ? (title: string) => `${customLabels.preview}: ${title}`
    : messages.previewLabel ?? ((title: string) => `${messages.preview}: ${title}`)) };
  const { locale } = useLocale();
  const inheritedDirection = useLocaleDirection();
  const dir = suppliedDirection ?? inheritedDirection;
  const formatNumber = (number: number) => new Intl.NumberFormat(locale, { useGrouping: false }).format(number);
  if (!sources.length) return null;
  return <LocaleDirectionProvider dir={dir}><TooltipProvider><section {...props} dir={dir} className={classes("pk-chat-sources", className)} aria-labelledby={headingId}>
    <div className="pk-chat-sources-heading"><h4 id={headingId}>{labels.sources}</h4><span className="pk-chat-source-count" aria-hidden="true">{formatNumber(sources.length)}</span></div>
    <ol role="list">{sources.map((source, index) => {
      const href = source.unavailable ? undefined : safeChatUrl(source.href);
      const domain = sourceDomain(href);
      const lastWord = source.title.trimEnd().lastIndexOf(" ") + 1;
      return <li key={source.id} data-unavailable={!href || undefined}>
        <div className="pk-chat-source-row">
          <span className="pk-chat-source-number" aria-hidden="true">{formatNumber(index + 1)}</span>
          <div className="pk-chat-source-name">
            {href ? <a href={href} rel="noreferrer" dir="auto">
              {source.title.slice(0, lastWord)}<span className="pk-chat-source-end"><span>{source.title.slice(lastWord)}</span><ExternalLinkIcon size="sm" aria-hidden="true" /></span>
            </a> : <span><bdi>{source.title}</bdi></span>}
            {domain ? <small><bdi>{domain}</bdi></small> : !href ? <small>{labels.unavailable}</small> : null}
          </div>
          {source.preview && <SourcePreview source={source} labels={labels} available={!!href} dir={dir} domain={domain} number={formatNumber(index + 1)} />}
        </div>
      </li>;
    })}</ol>
  </section></TooltipProvider></LocaleDirectionProvider>;
}
