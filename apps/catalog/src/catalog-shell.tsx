import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { themes, themeNames, shapeNames } from "@evenkit/tokens";
import {
  AdminShell, ArrowRightIcon, Button, ChevronsUpDownIcon, CodeXmlIcon, LayoutGridIcon, ListCollapseIcon, MoonIcon,
  SearchIcon, Select, SunIcon, Tooltip, TooltipContent, TooltipTrigger,
  type AdminLinkProps, type AdminNavGroup, type AdminSidebarState,
} from "@evenkit/ui";
import { entries, type CatalogEntry } from "./catalog-data";
import { byId, findEntries, isCatalogPath, sectionAt } from "./catalog-index";
import { catalogSections, navigationIcons, sectionForEntry } from "./catalog-navigation";
import { Directory, EntryPager, SearchResults, SectionPage } from "./catalog-directory";
import { isSearchShortcut, SearchShortcut, SiteBrand, SiteNavigation } from "./site-navigation";
import { readPreference, type CatalogPreferences } from "./use-catalog-preferences";
import "./catalog-shell.css";

const sidebarStates = ["expanded", "collapsed", "hidden"] as const;
const themeOptions = themeNames.map(name => ({ value: name, label: themes[name].name }));
const shapeOptions = shapeNames.map(shape => ({ value: shape, label: shape === "rounded" ? "Rounded" : "Square" }));

function initialPath() {
  const path = window.location.hash.slice(1);
  return isCatalogPath(path) ? path : "catalog";
}

function readExpandedSections(path: string): string[] {
  const activeSection = sectionAt(path)?.id ?? sectionForEntry(path)?.id;
  let saved: string[] = [];
  try {
    const stored: unknown = JSON.parse(localStorage.getItem("evenkit.catalog.sections") ?? "[]");
    if (Array.isArray(stored)) saved = catalogSections.filter(section => stored.includes(section.id)).map(section => section.id);
  } catch {
    // The active section remains available without saved preferences.
  }
  return [...new Set([...saved, ...(activeSection ? [activeSection] : [])])];
}

function Preferences({ theme, mode, shape, onThemeChange, onShapeChange, onToggleAppearance }: CatalogPreferences) {
  const appearance = mode === "light" ? "Switch to dark mode" : "Switch to light mode";
  return <div className="catalog-preferences">
    <Select id="theme-select" aria-label="Theme" value={theme} options={themeOptions} onValueChange={selected => {
      const value = themeNames.find(name => name === selected);
      if (value) onThemeChange(value);
    }} />
    <Select id="shape-select" aria-label="Corners" value={shape} options={shapeOptions} onValueChange={selected => {
      const value = shapeNames.find(name => name === selected);
      if (value) onShapeChange(value);
    }} />
    <Tooltip>
      <TooltipTrigger asChild>
        <Button shape="icon" variant="ghost" aria-label={appearance} onClick={onToggleAppearance}>
          {mode === "light" ? <MoonIcon /> : <SunIcon />}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" align="end">{appearance}</TooltipContent>
    </Tooltip>
  </div>;
}

function OverviewLink({ path, compact = false }: { path: string; compact?: boolean }) {
  return <a className="catalog-overview-link" href="#catalog" aria-label={compact ? "Catalog overview" : undefined}
    aria-current={path === "catalog" || path === "catalog-all" ? "page" : undefined}>
    <LayoutGridIcon />{!compact && <>Overview <span>{entries.length}<span className="pk-visually-hidden"> examples</span></span></>}
  </a>;
}

interface CatalogShellProps {
  preferences: CatalogPreferences;
  children: (entry: CatalogEntry) => ReactNode;
}

export function CatalogShell({ preferences, children }: CatalogShellProps) {
  const [query, setQuery] = useState("");
  const [path, setPath] = useState(initialPath);
  const [expandedSections, setExpandedSections] = useState(() => readExpandedSections(path));
  const [sidebarState, setSidebarState] = useState<AdminSidebarState>(() => readPreference("sidebar", sidebarStates, "expanded"));
  const searchRef = useRef<HTMLInputElement>(null);
  const previousPath = useRef(path);
  const searching = !!query.trim();
  const matches = searching ? findEntries(query) : entries;
  const section = sectionAt(path);
  const active = byId.get(path);
  const title = active?.name ?? section?.label ?? (path === "catalog-all" ? "All examples" : "Component catalog");
  // The command palette example owns this shortcut while it is on screen.
  const shortcutEnabled = path !== "command-palette" || searching;

  function clearSearch() {
    searchRef.current?.focus();
    setQuery("");
  }

  useEffect(() => {
    try {
      localStorage.setItem("evenkit.catalog.sidebar", sidebarState);
      localStorage.setItem("evenkit.catalog.sections", JSON.stringify(expandedSections));
    } catch {
      // Navigation still works when browser storage is unavailable.
    }
  }, [sidebarState, expandedSections]);

  useEffect(() => {
    const change = () => {
      const id = window.location.hash.slice(1);
      // Skip links and anchors inside an example keep the current page.
      if (!isCatalogPath(id)) return;
      setPath(id);
      const group = sectionAt(id)?.id ?? sectionForEntry(id)?.id;
      if (group) setExpandedSections(current => current.includes(group) ? current : [...current, group]);
      setQuery("");
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);

  useEffect(() => {
    document.title = `${searching ? "Search results" : title} · Evenkit`;
    if (previousPath.current !== path && document.activeElement === document.body) {
      // Continue keyboard navigation at the destination after a page link unmounts.
      document.getElementById("catalog-main")?.focus({ preventScroll: true });
    }
    previousPath.current = path;
    window.scrollTo(0, 0);
  }, [path, query, searching, title]);

  useEffect(() => {
    if (!shortcutEnabled) return;
    function openSearch(event: KeyboardEvent) {
      if (!isSearchShortcut(event)) return;
      event.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
    }
    document.addEventListener("keydown", openSearch);
    return () => document.removeEventListener("keydown", openSearch);
  }, [shortcutEnabled]);

  // A link to the current example won't fire hashchange. Clear the search on
  // a normal visit, but leave the current tab alone for modified clicks.
  function followLink(event: MouseEvent<HTMLElement>) {
    if (!searching || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (link?.hash === `#${path}`) setQuery("");
  }

  const visible = new Set(matches.map(entry => entry.id));
  const navigation: AdminNavGroup[] = catalogSections.flatMap(group => {
    const items = group.entryIds.filter(id => visible.has(id)).map(id => ({
      id, label: byId.get(id)!.name, href: `#${id}`, icon: navigationIcons[id],
    }));
    return items.length ? [{
      id: group.id, label: group.label, icon: group.icon, items,
      ...(!searching ? {
        expanded: expandedSections.includes(group.id),
        onExpandedChange: (open: boolean) => setExpandedSections(current => open ? [...current, group.id] : current.filter(id => id !== group.id)),
      } : {}),
    }] : [];
  });

  function renderLink({ onClick, ...props }: AdminLinkProps) {
    return <a {...props} onClick={event => { onClick?.(event); followLink(event); }}
      data-section-current={section?.entryIds.includes(props.href.slice(1)) || undefined} />;
  }

  const toggleLabel = expandedSections.length ? "Collapse all sections" : "Expand all sections";
  const toggleSections = <button type="button" className="catalog-group-toggle" aria-label={toggleLabel}
    onClick={() => setExpandedSections(expandedSections.length ? [] : catalogSections.map(group => group.id))}>
    {expandedSections.length ? <ListCollapseIcon /> : <ChevronsUpDownIcon />}<span>{toggleLabel}</span>
  </button>;

  return <AdminShell
    className={`catalog-app catalog-${preferences.mode}`}
    brand={<div className="catalog-masthead" data-mode={preferences.mode} onClick={followLink}>
      <div className="catalog-wordmark"><SiteBrand /><span>v{__EVENKIT_VERSION__}</span></div>
      <OverviewLink path={path} />
    </div>}
    compactBrand={<div className="catalog-masthead" data-mode={preferences.mode} onClick={followLink}>
      <div className="catalog-wordmark">
        <Tooltip><TooltipTrigger asChild><SiteBrand compact /></TooltipTrigger><TooltipContent side="right">Evenkit home</TooltipContent></Tooltip>
      </div>
      <OverviewLink path={path} compact />
    </div>}
    sidebarState={sidebarState}
    onSidebarStateChange={setSidebarState}
    navigation={navigation}
    {...(active && !searching ? { activeItemId: active.id } : {})}
    renderLink={renderLink}
    navLabel="Components"
    contentId="catalog-main"
    header={<div className="catalog-tools" onClick={followLink}>
      <SiteBrand />
      <SiteNavigation current={path} />
      <label className="catalog-search">
        <SearchIcon size="sm" />
        <input ref={searchRef} id="component-search" type="search" aria-label="Search components" placeholder="Search…"
          aria-keyshortcuts={shortcutEnabled ? "Meta+k Control+k" : undefined} value={query} onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing || !searching) return;
            if (event.key === "Escape") { event.preventDefault(); clearSearch(); }
            if (event.key === "ArrowDown" || event.key === "Enter") {
              const first = document.querySelector<HTMLAnchorElement>(".catalog-results a");
              if (!first) return;
              event.preventDefault();
              if (event.key === "Enter") first.click();
              else first.focus();
            }
          }} />
        {!query && shortcutEnabled && <SearchShortcut />}
      </label>
    </div>}
    actions={<Preferences {...preferences} />}
    footer={<>
      {!searching && toggleSections}
      <a className="catalog-setup" href="#home-start"><CodeXmlIcon />Get started<ArrowRightIcon size="sm" /></a>
    </>}
    compactFooter={!searching && <Tooltip>
      <TooltipTrigger asChild>{toggleSections}</TooltipTrigger>
      <TooltipContent side="right">{toggleLabel}</TooltipContent>
    </Tooltip>}
  >
    {searching ? <div onClick={followLink}><SearchResults query={query.trim()} results={matches} clear={clearSearch} /></div>
      : active ? <>{children(active)}<EntryPager entry={active} /></>
      : section ? <SectionPage section={section} />
      : <Directory alphabetical={path === "catalog-all"} />}
  </AdminShell>;
}
