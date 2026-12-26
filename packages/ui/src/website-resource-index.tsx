"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button, ButtonLink } from "./button.js";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog.js";
import { Input } from "./field.js";
import { Image } from "./image.js";
import { classes } from "./classes.js";
import { safeChatUrl } from "./rich-chat-urls.js";
import { ArrowLeft, ArrowRight, BookOpen, FileText, Expand } from "lucide-react";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";
import { formatNumber } from "./formatting-utils.js";

export interface ResourceIndexLabels {
  search: string; category: string; allCategories: string; contentType: string; allContent: string; resources: string; caseStudies: string;
  clear: string; results: string; empty: string; pages: string; previousLabel: string; previous: string; nextLabel: string; next: string;
  count: (count: number, category: string | null, locale: string) => string;
  metadata: (category: string, kind: WebsiteResource["kind"]) => string;
  readLabel: (title: string, kind: WebsiteResource["kind"]) => string;
  read: (kind: WebsiteResource["kind"]) => string;
  page: (current: number, total: number, locale: string) => string;
}
export interface ImageGalleryLabels {
  empty: string; previousLabel: string; previous: string; nextLabel: string; next: string;
  view: (alt: string) => string;
  count: (current: number, total: number, locale: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { resourceIndex: ResourceIndexLabels; imageGallery: ImageGalleryLabels } }
const resourceLabels: ResourceIndexLabels = {
  search: "Search resources", category: "Category", allCategories: "All categories", contentType: "Content type", allContent: "All content", resources: "Resources", caseStudies: "Case studies", clear: "Clear resource filters", results: "Resource results", empty: "No resources match these filters.", pages: "Resource pages", previousLabel: "Previous page", previous: "Previous", nextLabel: "Next page", next: "Next",
  count: (count, category, locale) => `${formatNumber(count, { locale })} ${count === 1 ? "result" : "results"}${category ? ` in ${category}` : ""}`,
  metadata: (category, kind) => `${category} · ${kind === "case-study" ? "Case study" : "Resource"}`,
  readLabel: title => `Read ${title}`, read: kind => `Read ${kind === "case-study" ? "case study" : "resource"}`,
  page: (current, total, locale) => `Page ${formatNumber(current, { locale })} of ${formatNumber(total, { locale })}`,
};
const galleryLabels: ImageGalleryLabels = { empty: "No images yet.", previousLabel: "Previous image", previous: "Previous", nextLabel: "Next image", next: "Next", view: alt => `View ${alt}`, count: (current, total, locale) => `${formatNumber(current, { locale })} of ${formatNumber(total, { locale })}` };

export interface WebsiteResource {
  id: string;
  title: string;
  description: string;
  category: string;
  kind: "resource" | "case-study";
  href?: string;
  image?: string;
  imageAlt?: string;
  date?: string;
}
export interface ResourceIndexProps {
  dir?: "ltr" | "rtl" | "auto";
  labels?: Partial<ResourceIndexLabels>;
  title: string;
  resources: readonly WebsiteResource[];
  pageSize?: number;
  onOpen?: (resource: WebsiteResource) => void;
  className?: string;
}
export function ResourceIndex({ title, resources, pageSize = 6, onOpen, className, labels: overrides, dir: suppliedDir }: ResourceIndexProps) {
  const { locale } = useLocale();
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const labels = useComponentLabels("resourceIndex", resourceLabels, overrides);
  const id = useId();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(1);
  const resultsRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const perPage = Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 6;
  const categories = [...new Set(resources.map(resource => resource.category))];
  const effectiveCategory = categories.includes(category) ? category : "";
  const filtered = resources.filter(resource => (!effectiveCategory || resource.category === effectiveCategory) && (!kind || resource.kind === kind) && `${resource.title} ${resource.description}`.toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)));
  const pages = Math.max(1, Math.ceil(filtered.length / perPage)), current = Math.min(page, pages);
  const hasFilters = Boolean(query || effectiveCategory || kind);
  function clearFilters() { setQuery(""); setCategory(""); setKind(""); setPage(1); searchRef.current?.focus(); }
  if (!resources.length && !hasFilters) return <section className={classes("pk-content-section pk-resource-index", className)} dir={dir} aria-labelledby={id}>
    <h2 id={id}>{title}</h2><p className="pk-resource-count" role="status">{labels.count(0, null, locale)}</p>
  </section>;
  return <LocaleDirectionProvider dir={dir}><section className={classes("pk-content-section pk-resource-index", className)} dir={dir} aria-labelledby={id}>
    <h2 id={id}>{title}</h2><div className="pk-resource-filters">
      <label>{labels.search}<Input ref={searchRef} type="search" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} /></label>
      <label>{labels.category}<select className="pk-select" value={effectiveCategory} onChange={event => { setCategory(event.target.value); setPage(1); }}><option value="">{labels.allCategories}</option>{categories.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>{labels.contentType}<select className="pk-select" value={kind} onChange={event => { setKind(event.target.value); setPage(1); }}><option value="">{labels.allContent}</option><option value="resource">{labels.resources}</option><option value="case-study">{labels.caseStudies}</option></select></label>
    </div><div className="pk-resource-summary"><p className="pk-resource-count" role="status">{labels.count(filtered.length, effectiveCategory || null, locale)}</p>{hasFilters && filtered.length ? <Button size="sm" variant="link" onClick={clearFilters}>{labels.clear}</Button> : null}</div>
    <div className="pk-content-grid" ref={resultsRef} tabIndex={-1} role="group" aria-label={labels.results}>{filtered.slice((current - 1) * perPage, current * perPage).map(resource => <article className="pk-content-card pk-resource-card" key={resource.id}>
      {resource.image ? <Image src={resource.image} alt={resource.imageAlt ?? ""} aspectRatio={16 / 9} /> : null}
      <p className="pk-content-eyebrow">{resource.kind === "case-study" ? <BookOpen aria-hidden="true" /> : <FileText aria-hidden="true" />}{labels.metadata(resource.category, resource.kind)}</p><h3>{resource.title}</h3><p>{resource.description}</p>
      {resource.date ? <time dir="auto" dateTime={resource.date}>{resource.date}</time> : null}
      {onOpen ? <Button className="pk-resource-read" variant="link" aria-label={labels.readLabel(resource.title, resource.kind)} onClick={() => onOpen(resource)}>{labels.read(resource.kind)}</Button> : safeChatUrl(resource.href) ? <ButtonLink className="pk-resource-read" variant="link" aria-label={labels.readLabel(resource.title, resource.kind)} href={safeChatUrl(resource.href)}>{labels.read(resource.kind)}</ButtonLink> : null}
    </article>)}</div>
    {!filtered.length ? <div className="pk-content-empty"><BookOpen aria-hidden="true" /><p>{labels.empty}</p><Button variant="outline" onClick={clearFilters}>{labels.clear}</Button></div> : null}
    {pages > 1 ? <nav className="pk-resource-pages pk-content-pagination" aria-label={labels.pages}><Button variant="outline" aria-label={labels.previousLabel} disabled={current === 1} onClick={() => { setPage(current - 1); resultsRef.current?.focus(); }}><ArrowLeft aria-hidden="true" />{labels.previous}</Button><span aria-live="polite">{labels.page(current, pages, locale)}</span><Button variant="outline" aria-label={labels.nextLabel} disabled={current === pages} onClick={() => { setPage(current + 1); resultsRef.current?.focus(); }}>{labels.next}<ArrowRight aria-hidden="true" /></Button></nav> : null}
  </section></LocaleDirectionProvider>;
}

export interface GalleryImage { id: string; src: string; alt: string; caption: string }
export interface ImageGalleryProps { title: string; images: readonly GalleryImage[]; className?: string; dir?: "ltr" | "rtl" | "auto"; labels?: Partial<ImageGalleryLabels> }
export function ImageGallery({ title, images, className, dir: suppliedDir, labels: overrides }: ImageGalleryProps) {
  const { locale } = useLocale();
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const labels = useComponentLabels("imageGallery", galleryLabels, overrides);
  const id = useId();
  const [activeId, setActiveId] = useState<string | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const section = useRef<HTMLElement | null>(null);
  const index = images.findIndex(image => image.id === activeId), active = images[index];
  useEffect(() => { if (activeId && !active) setActiveId(null); }, [active, activeId]);
  function move(offset: number) { const image = images[(index + offset + images.length) % images.length]; if (image) setActiveId(image.id); }
  return <LocaleDirectionProvider dir={dir}><section ref={section} tabIndex={-1} className={classes("pk-content-section", className)} dir={dir} aria-labelledby={id}>
    <h2 id={id}>{title}</h2><div className="pk-content-grid pk-gallery">{images.map(item => <figure key={item.id}>
      <button type="button" className="pk-gallery-trigger" aria-label={labels.view(item.alt)} onClick={event => { trigger.current = event.currentTarget; setActiveId(item.id); }}><Image src={item.src} alt={item.alt} aspectRatio={4 / 3} retryable={false} /><span className="pk-gallery-expand" aria-hidden="true"><Expand /></span></button><figcaption>{item.caption}</figcaption>
    </figure>)}</div>{!images.length ? <p>{labels.empty}</p> : null}
    <Dialog open={!!active} onOpenChange={open => { if (!open) setActiveId(null); }}>
      <DialogContent size="lg" className="pk-gallery-dialog" onCloseAutoFocus={event => { event.preventDefault(); (trigger.current?.isConnected ? trigger.current : section.current)?.focus(); }} onKeyDown={event => {
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        if (event.key === "ArrowRight") { event.preventDefault(); move(rtl ? -1 : 1); }
        if (event.key === "ArrowLeft") { event.preventDefault(); move(rtl ? 1 : -1); }
      }}><DialogTitle>{active?.alt ?? title}</DialogTitle><DialogDescription>{active?.caption}</DialogDescription>
        {active ? <Image src={active.src} alt={active.alt} fit="contain" aspectRatio={4 / 3} /> : null}
        <div className="pk-resource-pages pk-content-pagination"><Button variant="outline" aria-label={labels.previousLabel} disabled={images.length < 2} onClick={() => move(-1)}><ArrowLeft aria-hidden="true" />{labels.previous}</Button><span role="status">{labels.count(index + 1, images.length, locale)}</span><Button variant="outline" aria-label={labels.nextLabel} disabled={images.length < 2} onClick={() => move(1)}>{labels.next}<ArrowRight aria-hidden="true" /></Button></div>
      </DialogContent>
    </Dialog>
  </section></LocaleDirectionProvider>;
}
