export interface SearchItem {
  id: string;
  title: string;
  excerpt: string;
  group: string;
}
export interface SearchFacet { id: string; label: string; count?: number }
export interface SearchQuery { query: string; facets: readonly string[]; page: number; pageSize: number }
export interface SearchPage { items: readonly SearchItem[]; total: number }
export interface SearchRequestContext { signal: AbortSignal }
export type SearchLoader = (query: SearchQuery, context: SearchRequestContext) => Promise<SearchPage>;
export interface HighlightPart { text: string; matched: boolean }

/** Literal matching keeps user queries out of regular expressions and HTML. */
export function highlightSearchText(text: string, query: string): HighlightPart[] {
  const terms = [...new Set(query.trim().split(/\s+/u).filter(Boolean))].sort((a, b) => b.length - a.length).slice(0, 20);
  if (!terms.length) return [{ text, matched: false }];
  const escaped = terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const matcher = new RegExp(escaped.join("|"), "giu");
  const parts: HighlightPart[] = [];
  let offset = 0;
  for (const match of text.matchAll(matcher)) {
    const index = match.index;
    if (index > offset) parts.push({ text: text.slice(offset, index), matched: false });
    parts.push({ text: match[0], matched: true });
    offset = index + match[0].length;
  }
  if (offset < text.length) parts.push({ text: text.slice(offset), matched: false });
  return parts.length ? parts : [{ text, matched: false }];
}

/** Small local datasets can use the same pagination contract as a server search. */
export function searchItems(items: readonly SearchItem[], request: SearchQuery): SearchPage {
  const terms = request.query.trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean);
  const filtered = items.filter(item => (!request.facets.length || request.facets.includes(item.group)) && terms.every(term => `${item.title} ${item.excerpt}`.toLocaleLowerCase().includes(term)));
  const size = Math.max(1, Math.min(100, Math.floor(request.pageSize) || 10));
  const page = Math.max(1, Math.floor(request.page) || 1);
  return { items: filtered.slice((page - 1) * size, page * size), total: filtered.length };
}
