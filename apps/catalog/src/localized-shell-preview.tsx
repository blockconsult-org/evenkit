import { useState } from "react";
import { AdminShell, Button, Checkbox, FolderIcon, LayoutDashboardIcon, LocaleProvider, SettingsIcon, type AdminNavGroup, type AdminSidebarState } from "@evenkit/ui";
import { shellLocalizationMessages } from "./shell-localization-messages.js";

const destinations = [
  { id: "overview", label: "Overview", href: "#shell-overview", icon: <LayoutDashboardIcon /> },
  { id: "projects", label: "Projects", href: "#shell-projects", icon: <FolderIcon /> },
  { id: "settings", label: "Settings", href: "#shell-settings", icon: <SettingsIcon /> },
];

export function LocalizedShellPreview() {
  const [language, setLanguage] = useState<"de" | "ar">("de");
  const [explicitLtr, setExplicitLtr] = useState(false);
  const [sidebarState, setSidebarState] = useState<AdminSidebarState>("expanded");
  const [expanded, setExpanded] = useState(true);
  const [activeId, setActiveId] = useState("overview");
  const navigation: readonly AdminNavGroup[] = [{ id: "workspace", label: "Host workspace", expanded, onExpandedChange: setExpanded, items: destinations }];
  const active = destinations.find(item => item.id === activeId);

  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized shell example">
    <h3>Navigation across languages</h3>
    <p className="forms-preview-note">Change language with the sidebar collapsed or the mobile drawer open. Page names belong to the application.</p>
    <div className="forms-preview-actions" role="group" aria-label="Shell example language">
      <Button variant="outline" aria-pressed={language === "de"} onClick={() => setLanguage("de")}>Deutsch</Button>
      <Button variant="outline" aria-pressed={language === "ar"} onClick={() => setLanguage("ar")}>العربية</Button>
      <Checkbox checked={explicitLtr} onCheckedChange={value => setExplicitLtr(value === true)} label="Keep shell left to right" />
    </div>
    <LocaleProvider locale={language === "de" ? "de-DE" : "ar-u-nu-arab"} dir={language === "ar" ? "rtl" : "ltr"} messages={shellLocalizationMessages[language]}>
      <div className="catalog-admin-preview">
        <AdminShell brand={<strong>Example workspace</strong>} header={<strong>{active?.label}</strong>} contentAs="section"
          {...(explicitLtr ? { dir: "ltr" as const } : {})}
          navigation={navigation} activeItemId={activeId} sidebarState={sidebarState} onSidebarStateChange={setSidebarState}
          renderLink={props => <a {...props} onClick={event => {
            props.onClick?.(event);
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
            event.preventDefault();
            const next = destinations.find(item => item.href === props.href);
            if (next) setActiveId(next.id);
          }} />}
        >
          <div className="catalog-shell-page"><h4>{active?.label} content</h4><p className="forms-preview-note">The selected page and navigation state remain in place when the language changes.</p></div>
        </AdminShell>
      </div>
    </LocaleProvider>
  </section>;
}
