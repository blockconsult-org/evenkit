import { useRef } from "react";
import {
  ArrowLeftIcon, ArrowRightIcon, Button, ChevronLeftIcon, ChevronRightIcon, CopyAction,
  EmptyState, LayoutGridIcon, ListIcon, SearchIcon, Tooltip, TooltipContent, TooltipTrigger,
} from "@evenkit/ui";
import type { CatalogEntry } from "./catalog-types";
import { alphabeticalEntries, bySection, orderedEntries, sectionPath } from "./catalog-index";
import { catalogSections, navigationIcons, sectionForEntry, type CatalogSection } from "./catalog-navigation";
import { SectionArt } from "./catalog-section-art";
import "./catalog-directory.css";

const letters = new Map<string, CatalogEntry[]>();
for (const entry of alphabeticalEntries) {
  const initial = entry.name.charAt(0).toUpperCase();
  if (!letters.has(initial)) letters.set(initial, []);
  letters.get(initial)!.push(entry);
}

function AlphabeticalIndex() {
  return <div className="catalog-alphabet">
    {Array.from(letters, ([letter, entries]) => <section key={letter}>
      <h2>{letter}</h2>
      <ul>{entries.map(entry => <li key={entry.id}>
        <a href={`#${entry.id}`}>{navigationIcons[entry.id]}{entry.name}</a>
      </li>)}</ul>
    </section>)}
  </div>;
}

export function Directory({ alphabetical }: { alphabetical: boolean }) {
  return <div className="catalog-directory">
    <header className="catalog-intro">
      <div>
        <h1>Component catalog<span aria-hidden="true">.</span></h1>
        <p>Explore {orderedEntries.length} live examples across {catalogSections.length} sections.</p>
      </div>
      <nav className="catalog-views" aria-label="Catalog view">
        <a href="#catalog" aria-current={!alphabetical ? "page" : undefined}><LayoutGridIcon size="sm" />Sections</a>
        <a href="#catalog-all" aria-current={alphabetical ? "page" : undefined}><ListIcon size="sm" />A–Z</a>
      </nav>
    </header>
    {alphabetical ? <AlphabeticalIndex /> :
      <ul className="catalog-sections">{catalogSections.map(section =>
        <li key={section.id}>
          <a className="catalog-card" href={`#${sectionPath(section)}`}>
            <SectionArt section={section} />
            <div className="catalog-card-caption">
              <h2>{section.label}</h2>
              <span>{section.entryIds.length} examples</span>
              <ArrowRightIcon size="sm" />
            </div>
          </a>
        </li>
      )}</ul>
    }
  </div>;
}

function Breadcrumbs({ section }: { section?: CatalogSection }) {
  return <nav className="catalog-breadcrumbs" aria-label="Breadcrumb">
    <a href="#catalog"><LayoutGridIcon size="sm" />Catalog</a>
    {section && <><ChevronRightIcon size="sm" /><a href={`#${sectionPath(section)}`}>{section.label}</a></>}
  </nav>;
}

function ExampleLink({ entry, showSection }: { entry: CatalogEntry; showSection?: boolean }) {
  return <li className="catalog-example-link">
    <span className="catalog-example-icon">{navigationIcons[entry.id]}</span>
    <div>
      <h2><a href={`#${entry.id}`} aria-describedby={`summary-${entry.id}`}>{entry.name}</a></h2>
      {showSection && <span>{sectionForEntry(entry.id)?.label}</span>}
      <p id={`summary-${entry.id}`}>{entry.description}</p>
    </div>
    <ChevronRightIcon size="sm" />
  </li>;
}

export function SectionPage({ section }: { section: CatalogSection }) {
  return <div className="catalog-directory">
    <header className="catalog-section-intro">
      <div>
        <Breadcrumbs />
        <h1>{section.label}</h1>
        <p>{section.entryIds.length} examples</p>
      </div>
      <SectionArt section={section} />
    </header>
    <ul className="catalog-examples">
      {bySection.get(section.id)?.map(entry => <ExampleLink key={entry.id} entry={entry} />)}
    </ul>
  </div>;
}

interface SearchResultsProps {
  query: string;
  results: readonly CatalogEntry[];
  clear: () => void;
}

export function SearchResults({ query, results, clear }: SearchResultsProps) {
  const list = useRef<HTMLUListElement>(null);
  return <div className="catalog-directory catalog-results">
    <p className="pk-visually-hidden" role="status">{results.length} {results.length === 1 ? "match" : "matches"}</p>
    {results.length ? <>
      <header className="catalog-intro">
        <div>
          <h1>Search results</h1>
          <p>{results.length} {results.length === 1 ? "example" : "examples"} for “<bdi>{query}</bdi>”</p>
        </div>
        <Button size="sm" variant="outline" onClick={clear}>Clear search</Button>
      </header>
      <ul className="catalog-examples" ref={list} onKeyDown={event => {
        if (event.key === "Escape") { clear(); return; }
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        const links = Array.from(list.current?.querySelectorAll("a") ?? []);
        const index = links.findIndex(link => link === event.target);
        if (index === 0 && event.key === "ArrowUp") document.getElementById("component-search")?.focus();
        else links[index + (event.key === "ArrowDown" ? 1 : -1)]?.focus();
      }}>
        {results.map(entry => <ExampleLink key={entry.id} entry={entry} showSection />)}
      </ul>
    </> : <div className="catalog-no-results">
      <EmptyState icon={<SearchIcon />} titleAs="h1" title="No components match your search"
        description={`No results for “${query}”. Try a component name or a state such as loading.`}
        action={<Button onClick={clear}>Clear search</Button>} />
    </div>}
  </div>;
}

function neighbors(entry: CatalogEntry) {
  const index = orderedEntries.indexOf(entry);
  return { previous: orderedEntries[index - 1], next: orderedEntries[index + 1] };
}

export function EntryHeading({ entry }: { entry: CatalogEntry }) {
  const { previous, next } = neighbors(entry);
  const section = sectionForEntry(entry.id);
  const url = new URL(`#${entry.id}`, window.location.href).href;
  return <div className="catalog-detail-heading">
    <div className="catalog-context">
      <Breadcrumbs {...(section && { section })} />
      <div className="catalog-steps">
        <CopyAction size="sm" shape="icon" variant="ghost" text={url} aria-label="Copy example link">Copy example link</CopyAction>
        {previous && <Tooltip>
          <TooltipTrigger asChild>
            <a href={`#${previous.id}`} aria-label={`Previous example, ${previous.name}`}><ChevronLeftIcon size="sm" /></a>
          </TooltipTrigger>
          <TooltipContent>{previous.name}</TooltipContent>
        </Tooltip>}
        {next && <Tooltip>
          <TooltipTrigger asChild>
            <a href={`#${next.id}`} aria-label={`Next example, ${next.name}`}><ChevronRightIcon size="sm" /></a>
          </TooltipTrigger>
          <TooltipContent>{next.name}</TooltipContent>
        </Tooltip>}
      </div>
    </div>
    <div className="catalog-title-row"><h1>{entry.name}</h1></div>
    <p className="catalog-description">{entry.description}</p>
  </div>;
}

export function EntryPager({ entry }: { entry: CatalogEntry }) {
  const { previous, next } = neighbors(entry);
  return <nav className="catalog-pager" aria-label="More examples">
    {previous && <a rel="prev" href={`#${previous.id}`}>
      <ArrowLeftIcon /><span><small>Previous</small>{previous.name}</span>
    </a>}
    {next && <a rel="next" href={`#${next.id}`}>
      <span><small>Next</small>{next.name}</span><ArrowRightIcon />
    </a>}
  </nav>;
}
