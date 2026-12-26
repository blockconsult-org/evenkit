"use client";

import { useEffect, useRef, useState } from "react";
import type { SearchLoader, SearchPage, SearchQuery } from "./search-results-model.js";
import { useComponentLabels } from "./localization.js";

export interface SearchRequestLabels { invalidPage: string; failed: string }
declare module "./localization.js" { interface KitMessageCatalog { searchRequest: SearchRequestLabels } }
const defaults: SearchRequestLabels = { invalidPage: "The search service returned an invalid page.", failed: "Search failed. Try again." };
type SearchFailure = keyof SearchRequestLabels | { message: string } | null;

export interface UseSearchOptions {
  load: SearchLoader;
  /** Change when account, permissions, locale, or source revision changes. */
  contextKey: string;
  pageSize?: number;
  debounceMs?: number;
  labels?: Partial<SearchRequestLabels>;
}

/** A superseded or unmounted request can never replace the current page. */
export function useSearchResults({ load, contextKey, pageSize = 10, debounceMs = 200, labels }: UseSearchOptions) {
  const text = useComponentLabels("searchRequest", defaults, labels);
  const size = Math.max(1, Math.min(100, Math.floor(pageSize) || 10));
  const [input, setInput] = useState<{ key: string; query: string; facets: readonly string[]; page: number }>({ key: contextKey, query: "", facets: [], page: 1 });
  const request: SearchQuery = input.key === contextKey ? { query: input.query, facets: input.facets, page: input.page, pageSize: size } : { query: "", facets: [], page: 1, pageSize: size };
  const [attempt, setAttempt] = useState(0);
  const identity = JSON.stringify([contextKey, request.query, request.facets, request.page, size, attempt]);
  const liveIdentity = useRef(identity);
  liveIdentity.current = identity;
  const loader = useRef(load);
  loader.current = load;
  const [response, setResponse] = useState<{ identity: string; data: SearchPage | null; loading: boolean; error: SearchFailure }>({ identity: "", data: null, loading: true, error: null });

  useEffect(() => {
    const controller = new AbortController();
    setResponse({ identity, data: null, loading: true, error: null });
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const result = await loader.current(request, { signal: controller.signal });
          if (controller.signal.aborted || liveIdentity.current !== identity) return;
          if (!result || !Number.isSafeInteger(result.total) || result.total < 0 || !Array.isArray(result.items) || result.items.length > size || new Set(result.items.map(item => item.id)).size !== result.items.length) {
            setResponse({ identity, data: null, loading: false, error: "invalidPage" });
            return;
          }
          const lastPage = Math.max(1, Math.ceil(result.total / size));
          if (request.page > lastPage) {
            setInput(previous => ({ ...(previous.key === contextKey ? previous : { key: contextKey, query: "", facets: [] }), page: lastPage }));
            return;
          }
          setResponse({ identity, data: result, loading: false, error: null });
        } catch (error: unknown) {
          if (!controller.signal.aborted && liveIdentity.current === identity) setResponse({ identity, data: null, loading: false, error: error instanceof Error && error.message.trim() ? { message: error.message } : "failed" });
        }
      })();
    }, Math.max(0, Math.min(2000, debounceMs)));
    return () => { clearTimeout(timer); controller.abort(); };
    // identity includes every request field; replacing an inline load callback must not restart a request.
  }, [identity, debounceMs]);

  const current = response.identity === identity;
  const update = (next: Partial<Pick<SearchQuery, "query" | "facets" | "page">>) => setInput({ key: contextKey, query: request.query, facets: request.facets, page: request.page, ...next });
  return {
    ...request, data: current ? response.data : null, loading: !current || response.loading, error: current && response.error ? typeof response.error === "string" ? text[response.error] : response.error.message : "",
    setQuery: (query: string) => update({ query, page: 1 }),
    setFacets: (facets: readonly string[]) => update({ facets: [...new Set(facets)], page: 1 }),
    setPage: (page: number) => update({ page: Math.max(1, Math.floor(page) || 1) }),
    retry: () => setAttempt(value => value + 1),
  };
}
