"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type AnchorHTMLAttributes, type CSSProperties, type FocusEvent, type MouseEventHandler, type ReactNode, type Ref } from "react";
import { foundation } from "@evenkit/tokens";
import { Button } from "./button.js";
import { classes } from "./classes.js";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "./dialog.js";
import { LayoutDashboardIcon, MenuIcon, PanelLeftCloseIcon, PanelLeftIcon, PanelLeftOpenIcon } from "./icons.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js";
import { AdminNavigation, type AdminNavigationProps } from "./admin-navigation.js";
import { defaultAdminShellLabels, type AdminShellLabels } from "./admin-shell-labels.js";
import { LocaleDirectionProvider, useComponentLabels, useLocaleDirection } from "./localization.js";
import { sidebarWidths, useAdminSidebarDrag } from "./use-admin-sidebar-drag.js";

export type AdminSidebarState = "expanded" | "collapsed" | "hidden";

export interface AdminNavItem {
  id: string;
  label: string;
  href: string;
  icon?: ReactNode;
  end?: ReactNode;
}

export interface AdminNavGroup {
  id?: string;
  label?: string;
  icon?: ReactNode;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  items: readonly AdminNavItem[];
}

export interface AdminLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  className: string;
  children: ReactNode;
  ref?: Ref<HTMLAnchorElement>;
}

export interface AdminShellProps {
  brand: ReactNode;
  compactBrand?: ReactNode;
  navigation: readonly AdminNavGroup[];
  header: ReactNode;
  children: ReactNode;
  activeItemId?: string;
  actions?: ReactNode;
  footer?: ReactNode;
  compactFooter?: ReactNode;
  sidebarState?: AdminSidebarState;
  defaultSidebarState?: AdminSidebarState;
  onSidebarStateChange?: (state: AdminSidebarState) => void;
  contentId?: string;
  navLabel?: string;
  className?: string;
  contentAs?: "main" | "section";
  renderLink?: (props: AdminLinkProps) => ReactNode;
  labels?: Partial<AdminShellLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

export function AdminShell({ brand, compactBrand, navigation, header, children, activeItemId, actions, footer, compactFooter, sidebarState: controlledSidebarState, defaultSidebarState = "expanded", onSidebarStateChange, contentId, navLabel, className, contentAs: Content = "main", renderLink, labels: suppliedLabels, dir }: AdminShellProps) {
  const labels = useComponentLabels("adminShell", defaultAdminShellLabels, suppliedLabels);
  const configuredDir = useLocaleDirection();
  const resolvedDir = dir ?? configuredDir;
  const navigationLabel = navLabel ?? labels.navigation;
  const generatedId = useId();
  const mainId = contentId ?? `pk-admin-content-${generatedId}`;
  const sidebarId = `pk-admin-sidebar-${generatedId}`;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [wideLayout, setWideLayout] = useState(true);
  const [openControl, setOpenControl] = useState(false);
  const [openMenuTooltip, setOpenMenuTooltip] = useState(false);
  const [internalSidebarState, setInternalSidebarState] = useState(defaultSidebarState);
  const sidebarState = controlledSidebarState ?? internalSidebarState;
  const shellRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const cycleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const restoringMenuFocus = useRef(false);
  const headerRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLElement>(null);
  const sidebarFocusRef = useRef<HTMLElement | null>(null);

  function changeSidebarState(nextState: AdminSidebarState) {
    if (nextState === sidebarState) return;
    setOpenControl(false);
    if (controlledSidebarState === undefined) setInternalSidebarState(nextState);
    onSidebarStateChange?.(nextState);
  }

  const drag = useAdminSidebarDrag({ state: sidebarState, wideLayout, frameRef, sidebarRef, onChange: changeSidebarState });
  const cycle = sidebarState === "expanded"
    ? { state: "collapsed" as const, label: labels.minimiseSidebar, icon: <PanelLeftCloseIcon /> }
    : sidebarState === "collapsed"
      ? { state: "hidden" as const, label: labels.hideSidebar, icon: <PanelLeftIcon /> }
      : { state: "expanded" as const, label: labels.expandSidebar, icon: <PanelLeftOpenIcon /> };
  const sidebarView = drag.width === null ? sidebarState === "expanded" ? "expanded" : "collapsed"
    : drag.width < (sidebarWidths.collapsed + sidebarWidths.expanded) / 2 ? "collapsed" : "expanded";
  const frameStyle: CSSProperties & { "--pk-admin-sidebar-width"?: string } = drag.width === null ? {} : { "--pk-admin-sidebar-width": `${drag.width}px` };

  function changeControlTooltip(open: boolean) {
    if (drag.dragging || (open && cycleRef.current?.getClientRects().length === 0)) return;
    setOpenControl(open);
  }

  function restoreMobileFocus(event: FocusEvent<HTMLElement>) {
    const menu = menuRef.current;
    // CSS can hide the focused desktop control before ResizeObserver runs.
    if (event.relatedTarget === null && event.target.getClientRects().length === 0 && menu && menu.getClientRects().length > 0) {
      restoringMenuFocus.current = true;
      try { menu.focus(); }
      finally { restoringMenuFocus.current = false; }
    }
  }

  function sidebarBlur(event: FocusEvent<HTMLElement>) {
    restoreMobileFocus(event);
    if (event.relatedTarget !== null || !sidebarRef.current?.inert) sidebarFocusRef.current = null;
  }

  const closeDrawerFromBrand: MouseEventHandler<HTMLDivElement> = (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!link || !event.currentTarget.contains(link) || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    setDrawerOpen(false);
  };

  useLayoutEffect(() => {
    const header = headerRef.current;
    const content = contentRef.current;
    if (!header || !content) return;
    const measure = () => {
      const height = `${header.getBoundingClientRect().height}px`;
      if (content.style.getPropertyValue("--pk-admin-header-height") !== height) {
        content.style.setProperty("--pk-admin-header-height", height);
      }
    };
    measure();
    // Let the header finish wrapping before updating all content scroll offsets.
    let frame: number | undefined;
    const observer = new ResizeObserver(() => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    observer.observe(header);
    return () => {
      observer.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, []);

  useLayoutEffect(() => {
    if (sidebarState !== "hidden" || (!sidebarRef.current?.contains(document.activeElement) && !(sidebarFocusRef.current && document.activeElement === document.body))) return;
    const restore = cycleRef.current;
    if (restore && restore.getClientRects().length > 0) restore.focus();
    else contentRef.current?.focus();
    sidebarFocusRef.current = null;
  }, [sidebarState]);

  useEffect(() => { if (drag.dragging) setOpenControl(false); }, [drag.dragging]);

  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const breakpoint = Number.parseFloat(foundation.breakpoint.md);
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const wide = entry.contentRect.width > breakpoint;
      setWideLayout(wide);
      if (wide) {
        setDrawerOpen(false);
        setOpenMenuTooltip(false);
      }
      else {
        drag.cancel();
        if (cycleRef.current?.getClientRects().length === 0) setOpenControl(false);
      }
    });
    observer.observe(shell);
    return () => observer.disconnect();
  }, [drag.cancel]);

  const navProps: AdminNavigationProps = { groups: navigation, activeItemId, label: navigationLabel, renderLink };

  return (
    <LocaleDirectionProvider dir={resolvedDir}><TooltipProvider><div className={classes("pk-admin-shell", className)} ref={shellRef} dir={resolvedDir}>
      <a className="pk-admin-skip" href={`#${mainId}`}>{labels.skipToContent}</a>
      <div ref={frameRef} style={frameStyle} className="pk-admin-frame" data-sidebar-state={sidebarState} data-dragging={drag.dragging || undefined}>
        <aside className="pk-admin-sidebar" data-sidebar-state={sidebarState} data-sidebar-view={sidebarView} aria-label={labels.sidebar}>
          {/* Only the panel becomes inert. The separator can reopen it from the same landmark. */}
          <div className="pk-admin-sidebar-panel" ref={sidebarRef} id={sidebarId}
            onFocusCapture={(event) => { sidebarFocusRef.current = event.target; }} onBlurCapture={sidebarBlur}
            aria-hidden={sidebarState === "hidden" || undefined} inert={sidebarState === "hidden"}>
            <div className="pk-admin-sidebar-inner">
              <div className="pk-admin-brand"><div className="pk-admin-full-brand">{brand}</div><div className="pk-admin-compact-brand">{compactBrand ?? <LayoutDashboardIcon />}</div></div>
              <AdminNavigation {...navProps} collapsed={sidebarState === "collapsed"} tooltipsEnabled={wideLayout} suppressTooltips={drag.dragging} />
              {footer ? <div className="pk-admin-sidebar-footer pk-admin-full-footer">{footer}</div> : null}
              {compactFooter ? <div className="pk-admin-sidebar-footer pk-admin-compact-footer">{compactFooter}</div> : null}
            </div>
          </div>
          <div {...drag.handleProps} onBlurCapture={restoreMobileFocus} className="pk-admin-resize" role="separator" tabIndex={0}
            aria-label={labels.resizeSidebar} aria-orientation="vertical" aria-controls={sidebarId}
            aria-valuemin={0} aria-valuemax={sidebarWidths.expanded} aria-valuenow={Math.round(drag.width ?? sidebarWidths[sidebarState])}
            aria-valuetext={labels[sidebarState]} />
        </aside>
        <div className="pk-admin-workspace">
          <header ref={headerRef} className="pk-admin-header">
            <Dialog open={drawerOpen} onOpenChange={(open) => { setDrawerOpen(open); if (open) setOpenMenuTooltip(false); }}>
              <Tooltip open={!wideLayout && !drawerOpen && openMenuTooltip} onOpenChange={(open) => setOpenMenuTooltip(open && !!menuRef.current?.getClientRects().length)}>
                <TooltipTrigger asChild onFocus={(event) => { if (restoringMenuFocus.current) event.preventDefault(); }}>
                  <DialogTrigger asChild>
                    <Button ref={menuRef} variant="ghost" shape="icon" className="pk-admin-menu" aria-label={labels.openNavigation}>
                      <MenuIcon />
                    </Button>
                  </DialogTrigger>
                </TooltipTrigger>
                {/* The drawer replaces this hint and must own Escape immediately. */}
                {!drawerOpen ? <TooltipContent side="bottom">{labels.openNavigation}</TooltipContent> : null}
              </Tooltip>
              <DialogContent
                className="pk-admin-drawer"
                closeLabel={labels.closeNavigation}
                dir={resolvedDir}
                onCloseAutoFocus={(event) => {
                  const menu = menuRef.current;
                  if (!menu) return;
                  event.preventDefault();
                  if (menu.getClientRects().length === 0) {
                    contentRef.current?.focus();
                  } else {
                    restoringMenuFocus.current = true;
                    try { menu.focus(); }
                    finally { restoringMenuFocus.current = false; }
                  }
                }}
              >
                <DialogTitle className="pk-admin-drawer-title">{navigationLabel}</DialogTitle>
                <DialogDescription className="pk-admin-visually-hidden">{labels.drawerDescription}</DialogDescription>
                <div className="pk-admin-brand pk-admin-drawer-brand" onClick={closeDrawerFromBrand}>{brand}</div>
                <AdminNavigation {...navProps} onNavigate={() => setDrawerOpen(false)} />
                {footer ? <div className="pk-admin-sidebar-footer">{footer}</div> : null}
              </DialogContent>
            </Dialog>
            <div className="pk-admin-sidebar-controls" role="group" aria-label={labels.sidebarDisplay} onBlurCapture={restoreMobileFocus}>
              <Tooltip open={wideLayout && !drag.dragging && openControl} onOpenChange={changeControlTooltip}><TooltipTrigger asChild><Button ref={cycleRef} variant="ghost" shape="icon" size="sm" aria-label={cycle.label} onClick={() => { drag.cancel(); changeSidebarState(cycle.state); }}>{cycle.icon}</Button></TooltipTrigger><TooltipContent side="bottom">{cycle.label}</TooltipContent></Tooltip>
            </div>
            <div className="pk-admin-header-content">{header}</div>
            {actions ? <div className="pk-admin-actions">{actions}</div> : null}
          </header>
          <Content className="pk-admin-content" id={mainId} ref={contentRef} tabIndex={-1}>{children}</Content>
        </div>
      </div>
    </div></TooltipProvider></LocaleDirectionProvider>
  );
}
