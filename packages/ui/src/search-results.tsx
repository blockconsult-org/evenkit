"use client";

import { useEffect, useId, useRef, type ComponentPropsWithoutRef } from "react";
import { Button } from "./button.js";
import { TextField } from "./field.js";
import { Checkbox } from "./selection-controls.js";
import { ActionMessage, EmptyState } from "./feedback.js";
import { ArrowLeftIcon, ArrowRightIcon, FileTextIcon, SearchIcon, XIcon } from "./icons.js";
import { classes } from "./classes.js";
import { highlightSearchText, type SearchFacet, type SearchItem } from "./search-results-model.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";
import { useDeferredFocus } from "./use-deferred-focus.js";

export * from "./search-results-model.js";
export { useSearchResults, type UseSearchOptions, type SearchRequestLabels } from "./use-search-results.js";

export interface SearchResultsLabels {
  search: string; results: string; filters: string; clearFilters: string; loading: string;
  empty: string; retry: string; previous: string; next: string; pagination: string;
  count: (total: number, locale?: string) => string;
  page: (page: number, pages: number, locale?: string) => string;
  clearSearch?: string;
  queryContext?: (query: string) => string;
}
export interface SearchResultsMessages extends SearchResultsLabels { facetCount: (count: number, locale: string) => string }
declare module "./localization.js" { interface KitMessageCatalog { searchResults: SearchResultsMessages } }
const defaults: SearchResultsMessages = {
  search: "Search help", results: "Search results", filters: "Filter by topic", clearFilters: "Clear filters",
  loading: "Searching…", empty: "No matching articles. Try another phrase or clear a filter.", retry: "Retry search",
  previous: "Previous page", next: "Next page", pagination: "Search pages",
  count: (total, locale = "en-US") => `${total.toLocaleString(locale)} ${total === 1 ? "result" : "results"}`,
  page: (page, pages, locale = "en-US") => `Page ${page.toLocaleString(locale)} of ${pages.toLocaleString(locale)}`,
  facetCount: (count, locale) => ` (${count.toLocaleString(locale)})`,
  clearSearch: "Clear search", queryContext: query => `Results for "${query}"`,
};

export interface SearchResultsProps extends Omit<ComponentPropsWithoutRef<"section">, "onSelect" | "children"> {
  query: string;
  items: readonly SearchItem[];
  total: number;
  page: number;
  pageSize: number;
  facets?: readonly SearchFacet[];
  selectedFacets?: readonly string[];
  loading?: boolean;
  error?: string;
  onQueryChange: (query: string) => void;
  onFacetChange?: (ids: readonly string[]) => void;
  onPageChange: (page: number) => void;
  onSelect: (item: SearchItem) => void;
  onRetry?: () => void;
  labels?: Partial<SearchResultsMessages>;
}

export function HighlightedText({ text, query }: { text: string; query: string }) {
  return <>{highlightSearchText(text, query).map((part, index) => part.matched ? <mark key={index}>{part.text}</mark> : part.text)}</>;
}

export function SearchResults({ query, items, total, page, pageSize, facets = [], selectedFacets = [], loading = false, error = "", onQueryChange, onFacetChange, onPageChange, onSelect, onRetry, labels, className, ...props }: SearchResultsProps) {
  const text = useComponentLabels("searchResults", defaults, labels);
  const { locale } = useLocale();
  const dir = useLocaleDirection();
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const pageFocus = useRef(false);
  const focus = useDeferredFocus();
  const pages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  const groups = [...new Set(items.map(item => item.group))];
  useEffect(() => { if (!loading && pageFocus.current) { pageFocus.current = false; focus.restore(heading.current); } }, [loading, page, focus.restore]);
  function changePage(next: number) { if (heading.current) focus.capture(heading.current); pageFocus.current = true; onPageChange(next); }
  function clearQuery() { onQueryChange(""); searchInput.current?.focus(); }
  return <LocaleDirectionProvider dir={props.dir}><section {...props} dir={props.dir ?? dir} className={classes("pk-search-results", className)} aria-labelledby={`${id}-title`}>
    <TextField ref={searchInput} fieldClassName="pk-help-search-field" label={text.search} type="search" controlSize="lg" startAdornment={<SearchIcon />} endAdornment={query ? <Button className="pk-search-clear" variant="ghost" size="sm" shape="icon" aria-label={text.clearSearch} title={text.clearSearch} onClick={clearQuery}><XIcon size="sm" /></Button> : null} maxLength={500} value={query} onChange={event => onQueryChange(event.target.value)} />
    {facets.length && onFacetChange ? <fieldset className="pk-search-facets"><legend>{text.filters}</legend><div>
      {facets.map(facet => <div key={facet.id} className="pk-search-facet" data-selected={selectedFacets.includes(facet.id) || undefined}><Checkbox label={<>{facet.label}{facet.count === undefined ? null : <span className="pk-search-facet-count">{text.facetCount(facet.count, locale)}</span>}</>} checked={selectedFacets.includes(facet.id)} onCheckedChange={checked => onFacetChange(checked === true ? [...selectedFacets, facet.id] : selectedFacets.filter(id => id !== facet.id))} /></div>)}
      {selectedFacets.length ? <Button variant="ghost" size="sm" onClick={() => onFacetChange([])}>{text.clearFilters}</Button> : null}
    </div></fieldset> : null}
    <div className="pk-search-result-overview"><div className="pk-search-result-heading"><h2 id={`${id}-title`} ref={heading} tabIndex={-1}>{text.results}</h2><span className="pk-search-result-count" role="status">{loading ? text.loading : error ? "" : text.count(total, locale)}</span></div>
      {query.trim() && text.queryContext ? <p className="pk-search-context">{text.queryContext(query.trim())}</p> : null}
    </div>
    <div className="pk-search-result-body" aria-busy={loading}>
      {error ? <ActionMessage tone="error" actions={onRetry ? <Button variant="outline" onClick={onRetry}>{text.retry}</Button> : undefined}>{error}</ActionMessage> : loading ? null : !items.length ? <EmptyState title={text.empty} size="sm" action={query ? <Button variant="outline" size="sm" onClick={clearQuery}>{text.clearSearch}</Button> : undefined} /> : groups.map((group, groupIndex) => <section key={group} aria-label={group} className="pk-search-result-group">
        <h3>{group}</h3><ul>{items.filter(item => item.group === group).map((item, index) => {
          const excerptId = `${id}-excerpt-${groupIndex}-${index}`;
          return <li key={item.id}>
            <button type="button" className="pk-search-result-link" aria-label={item.title} aria-describedby={item.excerpt ? excerptId : undefined} onClick={() => onSelect(item)}>
              <FileTextIcon className="pk-search-result-icon" aria-hidden="true" />
              <span>
                <HighlightedText text={item.title} query={query} />
                {item.excerpt ? <span id={excerptId} className="pk-search-result-excerpt"><HighlightedText text={item.excerpt} query={query} /></span> : null}
              </span>
              <ArrowRightIcon className="pk-search-result-arrow" size="sm" aria-hidden="true" />
            </button>
          </li>;
        })}</ul>
      </section>)}
    </div>
    {!error && total > pageSize ? <nav aria-label={text.pagination} className="pk-search-pagination"><Button variant="ghost" size="sm" startIcon={<ArrowLeftIcon />} disabled={loading || page <= 1} onClick={() => changePage(page - 1)}>{text.previous}</Button><span>{text.page(page, pages, locale)}</span><Button variant="ghost" size="sm" endIcon={<ArrowRightIcon />} disabled={loading || page >= pages} onClick={() => changePage(page + 1)}>{text.next}</Button></nav> : null}
  </section></LocaleDirectionProvider>;
}
