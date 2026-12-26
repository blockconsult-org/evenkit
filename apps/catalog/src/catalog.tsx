import { lazy, Suspense, useRef } from "react";
import type { ColorMode, Shape, ThemeName } from "@evenkit/tokens";
import { Button, CodeXmlIcon, CopyAction, ExternalLinkIcon, Spinner } from "@evenkit/ui";
import { CatalogShell } from "./catalog-shell";
import { EntryHeading } from "./catalog-directory";
import { expansionEntries } from "./expansion-entries";
import { foundationsEntries } from "./foundations-entries";
import { selectionEntries } from "./selection-entries";
import { formsEntries } from "./forms-entries";
import { navigationEntries } from "./navigation-entries";
import { overlaysEntries } from "./overlays-entries";
import { workflowsEntries } from "./workflows-entries";
import { roadmapEntries } from "./roadmap-entries";
import { authEntries } from "./auth-data";
import { websiteEntries } from "./website-entries";
import { CodeExample } from "./code-example";
import { previewTasks } from "./preview-tasks";
import { FieldPreview } from "./field-preview";
import { EmptyPreview } from "./empty-preview";
import { LoadingPreview } from "./loading-preview";
import { StatusPreview } from "./status-preview";
import { DialogPreview } from "./dialog-preview";
import { SelectPreview } from "./select-preview";
import { ButtonPreview } from "./button-preview";
import { TokenPreview } from "./token-preview";
import { ThemePreview } from "./theme-preview";
import type { CatalogPreferences } from "./use-catalog-preferences";

const IconPreview = lazy(() => import("./icon-preview").then((module) => ({ default: module.IconPreview })));
const ShellPreview = lazy(() => import("./shell-preview").then((module) => ({ default: module.ShellPreview })));
const TablePreview = lazy(() => import("./table-preview").then((module) => ({ default: module.TablePreview })));
const ChatPreview = lazy(() => import("./chat-preview").then((module) => ({ default: module.ChatPreview })));
const RichChatPreview = lazy(() => import("./rich-chat-preview").then((module) => ({ default: module.RichChatPreview })));
const TooltipPreview = lazy(() => import("./tooltip-preview").then((module) => ({ default: module.TooltipPreview })));
const FoundationsPreview = lazy(() => import("./foundations-preview").then((module) => ({ default: module.FoundationsPreview })));
const SelectionPreview = lazy(() => import("./selection-preview").then((module) => ({ default: module.SelectionPreview })));
const FormsPreview = lazy(() => import("./forms-preview").then((module) => ({ default: module.FormsPreview })));
const NavigationPreview = lazy(() => import("./navigation-preview").then((module) => ({ default: module.NavigationPreview })));
const OverlaysPreview = lazy(() => import("./overlays-preview").then((module) => ({ default: module.OverlaysPreview })));
const WorkflowsPreview = lazy(() => import("./workflows-preview").then((module) => ({ default: module.WorkflowsPreview })));
const RoadmapPreview = lazy(() => import("./roadmap-preview").then((module) => ({ default: module.RoadmapPreview })));
const WebsitePreview = lazy(() => import("./website-preview").then((module) => ({ default: module.WebsitePreview })));
const ExpansionPreview = lazy(() => import("./expansion-preview").then(module => ({ default: module.ExpansionPreview })));

const AuthPreview = lazy(() => import("./auth-preview").then(module => ({ default: module.AuthPreview })));

function Preview({ id, theme, mode, shape, onThemeChange }: { id: string; theme: ThemeName; mode: ColorMode; shape: Shape; onThemeChange: (theme: ThemeName) => void }) {
  if (expansionEntries.some(entry => entry.id === id)) return <ExpansionPreview id={id} />;
  if (authEntries.some(entry => entry.id === id) && (id === "login" || id === "signup" || id === "password-reset" || id === "new-password")) return <AuthPreview kind={id} />;
  if (websiteEntries.some(entry => entry.id === id)) return <WebsitePreview key={id} id={id} />;
  if (roadmapEntries.some(entry => entry.id === id)) return <RoadmapPreview id={id} />;
  if (foundationsEntries.some(entry => entry.id === id)) return <FoundationsPreview id={id} />;
  if (selectionEntries.some(entry => entry.id === id)) return <SelectionPreview id={id} />;
  if (formsEntries.some(entry => entry.id === id)) return <FormsPreview id={id} />;
  if (navigationEntries.some(entry => entry.id === id)) return <NavigationPreview id={id} />;
  if (overlaysEntries.some(entry => entry.id === id)) return <OverlaysPreview id={id} />;
  if (workflowsEntries.some(entry => entry.id === id)) return <WorkflowsPreview id={id} />;
  switch (id) {
    case "themes": return <ThemePreview theme={theme} mode={mode} onThemeChange={onThemeChange} />;
    case "tokens": return <TokenPreview theme={theme} mode={mode} shape={shape} />;
    case "icons": return <IconPreview />;
    case "admin-shell": return <ShellPreview />;
    case "data-table": return <TablePreview />;
    case "chat": return <ChatPreview />;
    case "rich-chat": return <RichChatPreview />;
    case "fields": return <FieldPreview />;
    case "select": return <SelectPreview />;
    case "dialog": return <DialogPreview />;
    case "tooltips": return <TooltipPreview />;
    case "status": return <StatusPreview />;
    case "loading": return <LoadingPreview />;
    case "empty": return <EmptyPreview />;
    default: return <ButtonPreview />;
  }
}

export function Catalog(preferences: CatalogPreferences) {
  const { theme, mode, shape, onThemeChange: setTheme } = preferences;
  const viewCode = useRef<HTMLButtonElement>(null);
  const example = useRef<HTMLElement>(null);
  const themeSetup = `<html lang="en" data-kit-theme="${theme}" data-kit-mode="${mode}" data-kit-shape="${shape}">`;

  // The fragment identifies a component. Keep it intact when moving within the entry.
  function jumpTo(target: HTMLElement | null) {
    if (!target) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }

  return <CatalogShell preferences={preferences}>
    {active => (
      <article className="catalog-detail" data-composition={active.group === "Compositions" ? active.id : undefined} key={active.id}>
        <EntryHeading entry={active} />
        <section className="catalog-preview" aria-label={`${active.name} live preview`} aria-describedby={previewTasks[active.id] ? "catalog-preview-task" : undefined}>
          <div className="catalog-preview-header">
            <h2>Live preview</h2>
            <Button ref={viewCode} size="sm" variant="ghost" startIcon={<CodeXmlIcon size="sm" />} aria-controls="catalog-usage" onClick={() => jumpTo(example.current)}>View code</Button>
            {previewTasks[active.id] && <p className="catalog-preview-task" id="catalog-preview-task">{previewTasks[active.id]}</p>}
          </div>
          <div className="catalog-preview-content"><Suspense fallback={<Spinner label="Loading component preview" />}><Preview id={active.id} theme={theme} mode={mode} shape={shape} onThemeChange={setTheme} /></Suspense></div>
        </section>
        <CodeExample key={active.id} code={active.usage} sectionRef={example} onBack={() => jumpTo(viewCode.current)} />
        <div className="catalog-information-grid">
          <section className="catalog-info-panel"><h2>Component details</h2><dl><div><dt>Owner</dt><dd>Evenkit</dd></div><div><dt>Maturity</dt><dd>Pilot, ready for evaluation</dd></div><div><dt>Source</dt><dd>{active.source}</dd></div></dl><a href={active.sourceUrl} target="_blank" rel="noreferrer">Reference documentation <ExternalLinkIcon size="sm" /></a></section>
          <section className="catalog-info-panel">
            <h2>Use in a project</h2>
            <p>Import the token stylesheet before the control stylesheet. Components ship ordinary CSS and do not require Tailwind.</p>
            <pre tabIndex={0}><code>{'import "@evenkit/tokens/css";\nimport "@evenkit/ui/css";'}</code></pre>
            <p>Apply this theme and corner style to your document root. Use <code>rounded</code> or <code>square</code> for all components, including dialogs and menus.</p>
            <pre tabIndex={0} aria-label="Theme and corner setup"><code>{themeSetup}</code></pre>
            <CopyAction text={themeSetup} size="sm" variant="ghost">Copy theme setup</CopyAction>
            <p>These local pilot packages have not been published. Build and pack them from this repository; installation steps are in the repository README.</p>
          </section>
        </div>
      </article>
    )}
  </CatalogShell>;
}
