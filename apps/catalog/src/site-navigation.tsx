import type { ComponentPropsWithRef } from "react";
import "./site-navigation.css";

export const siteLinks = [
  { label: "Components", home: "#home-components", catalog: "#catalog" },
  { label: "Themes", home: "#home-themes", catalog: "#themes" },
  { label: "Icons", home: "#icons", catalog: "#icons" },
  { label: "Get started", home: "#home-start", catalog: "#home-start" },
];

export function SiteBrand({ compact, ...props }: ComponentPropsWithRef<"a"> & { compact?: boolean }) {
  return <a className="site-brand" href="#home" aria-label="Evenkit home" {...props}>
    <span aria-hidden="true" />{!compact && "Evenkit"}
  </a>;
}

export function SiteNavigation({ current }: { current?: string }) {
  const active = current === "themes" || current === "theme-builder" ? "#themes" : current === "icons" ? "#icons" : "#catalog";
  return <nav className="site-links" aria-label="Main navigation">
    {siteLinks.map(({ label, home, catalog }) =>
      <a key={label} href={current ? catalog : home}
        aria-current={current && active === catalog ? (catalog === `#${current}` ? "page" : "location") : undefined}>
        {label}
      </a>
    )}
  </nav>;
}

export function SearchShortcut() {
  return <kbd className="site-shortcut" dir="ltr" aria-hidden="true">{/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"} K</kbd>;
}

export function isSearchShortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.shiftKey) return false;
  if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return false;
  return !(event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable], [role=menu], [role=listbox], [role=dialog], [role=alertdialog]"));
}
