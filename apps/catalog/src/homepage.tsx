import { lazy, Suspense, useEffect, useState, useTransition, type ReactNode } from "react";
import {
  ArrowRightIcon, Button, ButtonLink, ChevronRightIcon, CodeXmlIcon,
  CopyAction, DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger, LayoutGridIcon, MenuIcon, MoonIcon,
  SearchIcon, ShapesIcon, Spinner, SunIcon, Tabs, TabsContent, TabsList, TabsTrigger, TypeIcon,
} from "@evenkit/ui";
import { isSearchShortcut, SearchShortcut, SiteBrand, SiteNavigation, siteLinks } from "./site-navigation";
import { SiteFooter } from "./site-footer";
import { projectUrl, type Policy } from "./site-info";
import { Playground } from "./homepage-playground";
import type { CatalogPreferences } from "./use-catalog-preferences";
import "./homepage.css";

const CatalogSearch = lazy(() => import("./homepage-search"));

function SearchButton() {
  const [open, setOpen] = useState<boolean>();
  const [loading, startTransition] = useTransition();

  // The palette takes over shortcut handling and focus restoration after its first use.
  useEffect(() => {
    if (open !== undefined) return;
    function firstShortcut(event: KeyboardEvent) {
      if (!isSearchShortcut(event)) return;
      event.preventDefault();
      startTransition(() => setOpen(true));
    }
    document.addEventListener("keydown", firstShortcut);
    return () => document.removeEventListener("keydown", firstShortcut);
  }, [open, startTransition]);

  return <div className="home-search">
    <button type="button" aria-label="Search catalog" aria-haspopup="dialog" aria-busy={loading}
      aria-keyshortcuts="Meta+k Control+k" onClick={() => startTransition(() => setOpen(true))}>
      {loading ? <Spinner size="sm" label="Loading search" /> : <SearchIcon size="sm" />}
      <span>Search…</span>
    </button>
    <SearchShortcut />
    <Suspense fallback={null}>
      {open !== undefined && <CatalogSearch open={open} onOpenChange={setOpen} />}
    </Suspense>
  </div>;
}

function MobileNavigation() {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return <nav ref={setContainer} className="home-menu" aria-label="Main navigation">
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" shape="icon" aria-label="Open navigation"><MenuIcon /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent container={container} align="end" aria-label="Main navigation">
        {siteLinks.map(({ home: href, label }) =>
          <DropdownMenuItem asChild key={href}><a href={href}>{label}</a></DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><a href="#catalog">Open catalog <ArrowRightIcon size="sm" /></a></DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </nav>;
}

function Header({ mode, onToggleAppearance }: Pick<CatalogPreferences, "mode" | "onToggleAppearance">) {
  return <header className="home-header">
    <div className="home-container home-bar">
      <SiteBrand />
      <SiteNavigation />
      <div className="home-header-actions">
        <SearchButton />
        <Button variant="ghost" shape="icon" onClick={onToggleAppearance}
          aria-label={mode === "light" ? "Switch to dark mode" : "Switch to light mode"}>
          {mode === "light" ? <MoonIcon /> : <SunIcon />}
        </Button>
        <ButtonLink className="home-catalog-button" href="#catalog" endIcon={<ArrowRightIcon size="sm" />}>
          Open catalog
        </ButtonLink>
        <MobileNavigation />
      </div>
    </div>
  </header>;
}

function StackIllustration() {
  return <div className="home-art" dir="ltr">
    <img width="1440" height="1440" src="/evenkit-stack.webp" alt="" fetchPriority="high" />
    <a className="home-layer home-layer-ui" href="#buttons" aria-label="Components in the catalog">
      <svg viewBox="0 0 90 50" aria-hidden="true"><path d="M0 50 50 0H80" /><circle cy="50" r="4" /></svg>
      Components
    </a>
    <a className="home-layer home-layer-theme" href="#themes" aria-label="Themes in the catalog">
      <svg viewBox="0 0 108 54" aria-hidden="true"><path d="M108 0 54 54H10" /><circle cx="108" r="4" /></svg>
      Themes
    </a>
    <a className="home-layer home-layer-tokens" href="#tokens" aria-label="Tokens in the catalog">
      <svg viewBox="0 0 110 55" aria-hidden="true"><path d="M0 0 55 55H100" /><circle r="4" /></svg>
      Tokens
    </a>
  </div>;
}

function Technology() {
  return <ul className="home-tech" aria-label="Built with">
    <li>
      <svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
        <ellipse rx="11" ry="4.25" /><ellipse rx="11" ry="4.25" transform="rotate(60)" />
        <ellipse rx="11" ry="4.25" transform="rotate(-60)" /><circle r="1.6" fill="currentColor" />
      </svg>React 19
    </li>
    <li><span className="home-ts-mark" aria-hidden="true">TS</span>TypeScript</li>
    <li>
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M2 1h20l-1.8 20-8.2 2.4L3.8 21zm4.2 4 .2 2.4h8.5l-.2 2.4H6.65l.2 2.4h7.6l-.3 3.5-2.2.65-2.3-.65-.15-1.8H7.1l.36 3.7L12 19l4.5-1.4L17.6 5z" />
      </svg>Plain CSS
    </li>
  </ul>;
}

function Hero() {
  return <section className="home-hero" aria-labelledby="home-title">
    <div className="home-container home-intro">
      <div className="home-copy">
        <a className="home-release" href="#theme-builder">
          <span>v{__EVENKIT_VERSION__}</span>Explore the theme builder <ChevronRightIcon size="sm" />
        </a>
        <h1 id="home-title">React UI,<br />layer by layer<span>.</span></h1>
        <p>Use one set of design tokens to style everything from buttons to dashboards.</p>
        <div className="home-hero-actions">
          <ButtonLink size="lg" href="#buttons" endIcon={<ArrowRightIcon />}>Browse components</ButtonLink>
          <ButtonLink size="lg" variant="outline" href="#home-start" startIcon={<CodeXmlIcon />}>Get started</ButtonLink>
        </div>
        <Technology />
      </div>
      <StackIllustration />
    </div>
  </section>;
}

const collections = [
  {
    name: "Foundations", Icon: TypeIcon,
    links: [
      ["tokens", "Design tokens"], ["typography", "Typography"], ["icons", "Icons"],
      ["themes", "Themes"], ["theme-builder", "Theme builder"],
    ],
  },
  {
    name: "Components", Icon: ShapesIcon,
    links: [
      ["buttons", "Buttons"], ["fields", "Fields"], ["date-picker", "Date picker"],
      ["dialog", "Dialogs"], ["command-palette", "Command palette"],
    ],
  },
  {
    name: "Blocks & layouts", Icon: LayoutGridIcon,
    links: [
      ["admin-shell", "Admin shell"], ["dashboard", "Dashboard"], ["data-table", "Data table"],
      ["chat", "AI chat"], ["website-heroes", "Website heroes"],
    ],
  },
] as const;

function Library() {
  return <section className="home-container home-library" id="home-components" aria-labelledby="home-components-title">
    <div className="home-heading">
      <div>
        <h2 id="home-components-title">Explore the library</h2>
        <p>Try a component, inspect its states, and copy the React example.</p>
      </div>
      <a className="home-text-link" href="#catalog">View full catalog <ArrowRightIcon size="sm" /></a>
    </div>
    <div className="home-columns">
      {collections.map(({ name, Icon, links }) => <section key={name} className="home-collection">
        <h3><Icon />{name}</h3>
        <ul>{links.map(([id, label]) => <li key={id}>
          <a href={`#${id}`}>{label}<ChevronRightIcon size="sm" /></a>
        </li>)}</ul>
      </section>)}
    </div>
  </section>;
}

const starterCode = `import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { Button } from "@evenkit/ui";

export function App() {
  return <Button>Save changes</Button>;
}`;

const packCode = `git clone ${projectUrl}.git
cd evenkit
npm ci
npm run build:packages
mkdir -p .artifacts
npm pack --workspace @evenkit/tokens \\
  --workspace @evenkit/ui \\
  --pack-destination .artifacts`;

const installCode = `npm install \\
  ../evenkit/.artifacts/evenkit-tokens-${__EVENKIT_VERSION__}.tgz \\
  ../evenkit/.artifacts/evenkit-ui-${__EVENKIT_VERSION__}.tgz`;

// Keep the rendered snippets and clipboard text identical.
function Snippet({ source }: { source: string }) {
  const tokens = source.split(/("[^"]*"|\b(?:import|from|export|function|return|npm|mkdir)\b|--[\w-]+|\b(?:App|Button|html)\b)/g);
  return <code>{tokens.map((part, index) => {
    if (index % 2 === 0) return part;
    const type = part.startsWith('"') ? "string" : /^[A-Z]|^html$|^--/.test(part) ? "name" : "keyword";
    return <span key={index} data-token={type}>{part}</span>;
  })}</code>;
}

function GettingStarted({ theme, mode, shape }: Pick<CatalogPreferences, "theme" | "mode" | "shape">) {
  const steps = [
    { label: "Build", code: packCode, note: "Use Node.js 22.12 or later." },
    { label: "Install", code: installCode, note: "Run in your app. Adjust the path to your local Evenkit folder." },
    { label: "App.tsx", code: starterCode, note: "Import the token styles before the component styles." },
    { label: "Theme", code: `<html
  lang="en"
  data-kit-theme="${theme}"
  data-kit-mode="${mode}"
  data-kit-shape="${shape}"
>`, note: "These settings match your current playground." },
  ];
  return <section className="home-start" id="home-start" aria-labelledby="home-start-title">
    <div className="home-container home-start-grid">
      <div>
        <h2 id="home-start-title">Get started</h2>
        <p>Clone Evenkit from GitHub, build the packages locally and install them in your React 19 app.</p>
        <a className="home-text-link" href="#buttons">See the button examples <ArrowRightIcon size="sm" /></a>
      </div>
      <Tabs className="home-code" defaultValue="App.tsx">
        <TabsList aria-label="Setup examples">
          {steps.map(({ label }) => <TabsTrigger key={label} value={label}>{label}</TabsTrigger>)}
        </TabsList>
        {steps.map(({ label, code, note }) => <TabsContent key={label} value={label}>
          <pre tabIndex={0} aria-label={`${label} example`} dir="ltr"><Snippet source={code} /></pre>
          <div className="home-code-foot">
            <p>{note}</p>
            <CopyAction text={code} size="sm" variant="ghost" shape="icon" aria-label="Copy code">Copy code</CopyAction>
          </div>
        </TabsContent>)}
      </Tabs>
    </div>
  </section>;
}

export function SiteLayout({ children, page, mode, onToggleAppearance }: Pick<CatalogPreferences, "mode" | "onToggleAppearance"> & {
  children: ReactNode;
  page?: Policy["id"];
}) {
  const mainId = page ?? "home-main";
  return <div className="home-page" id={page ? undefined : "home"} data-appearance={mode}>
    <a className="home-skip" href={`#${mainId}`}>Skip to content</a>
    <Header mode={mode} onToggleAppearance={onToggleAppearance} />
    <main id={mainId} tabIndex={-1}>{children}</main>
    <SiteFooter topHref={page ? `#${page}` : "#home"} mode={mode} />
  </div>;
}

export function Homepage(preferences: CatalogPreferences) {
  return <SiteLayout {...preferences}>
    <Hero />
    <Playground {...preferences} />
    <Library />
    <GettingStarted {...preferences} />
  </SiteLayout>;
}
