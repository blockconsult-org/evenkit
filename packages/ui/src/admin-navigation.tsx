"use client";

import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState, type MouseEventHandler, type ReactNode } from "react";
import { ChevronDownIcon, CircleIcon, LayoutDashboardIcon } from "./icons.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";
import type { AdminLinkProps, AdminNavGroup, AdminShellProps } from "./admin-shell.js";
import { useLocaleFormatters } from "./localization.js";

export interface AdminNavigationProps {
  groups: readonly AdminNavGroup[];
  activeItemId: string | undefined;
  label: string;
  renderLink: ((props: AdminLinkProps) => ReactNode) | undefined;
  onNavigate?: () => void;
  collapsed?: boolean;
  tooltipsEnabled?: boolean;
  suppressTooltips?: boolean;
}

interface NavLinkProps extends Omit<AdminLinkProps, "ref"> {
  renderLink: AdminShellProps["renderLink"];
}

const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(function NavLink({ renderLink, ...props }, ref) {
  return renderLink ? renderLink({ ...props, ref }) : <a {...props} ref={ref} />;
});

export function AdminNavigation({ groups, activeItemId, label, renderLink, onNavigate, collapsed = false, tooltipsEnabled = true, suppressTooltips = false }: AdminNavigationProps) {
  const { formatNumber } = useLocaleFormatters();
  const navigationId = useId();
  const navigationRef = useRef<HTMLElement>(null);
  const disclosureFocus = useRef<HTMLElement | null>(null);
  const [tooltipSide, setTooltipSide] = useState<"left" | "right">("right");
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const activeGroupExpanded = groups.find(group => group.items.some(item => item.id === activeItemId))?.expanded;
  const navigate: MouseEventHandler<HTMLAnchorElement> = (event) => {
    const link = event.currentTarget;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    onNavigate?.();
  };

  useEffect(() => {
    // A new desktop focus can arrive before the observer's width update commits.
    if (suppressTooltips || !collapsed || (!tooltipsEnabled && navigationRef.current?.getClientRects().length === 0)) setOpenItemId(null);
  }, [collapsed, tooltipsEnabled, suppressTooltips]);

  useLayoutEffect(() => {
    const navigation = navigationRef.current;
    if (!navigation) return;
    const revealActive = () => {
      const active = navigation.querySelector<HTMLElement>(".pk-admin-nav-link[aria-current='page']");
      if (!active || active.closest("[inert]") || active.getClientRects().length === 0 || navigation.clientHeight === 0) return;
      const bounds = navigation.getBoundingClientRect();
      const item = active.getBoundingClientRect();
      const style = window.getComputedStyle(navigation);
      const top = bounds.top + Number.parseFloat(style.paddingTop);
      const bottom = bounds.bottom - Number.parseFloat(style.paddingBottom);
      if (item.bottom > bottom) navigation.scrollTop += item.bottom - bottom;
      else if (item.top < top) navigation.scrollTop -= top - item.top;
    };
    revealActive();
    const observer = new ResizeObserver(revealActive);
    observer.observe(navigation);
    const activeDisclosure = navigation.querySelector(".pk-admin-nav-group[data-active] .pk-admin-nav-disclosure");
    if (activeDisclosure) observer.observe(activeDisclosure);
    return () => observer.disconnect();
  }, [activeItemId, activeGroupExpanded, collapsed]);

  useLayoutEffect(() => {
    const focused = disclosureFocus.current;
    const navigation = navigationRef.current;
    if (!focused?.isConnected || !navigation?.contains(focused)) return;
    const disclosure = focused.closest<HTMLElement>(".pk-admin-nav-disclosure[inert]");
    if (!disclosure || (document.activeElement !== focused && document.activeElement !== document.body)) return;
    const trigger = disclosure.parentElement?.querySelector<HTMLButtonElement>(".pk-admin-nav-group-trigger");
    if (trigger && !trigger.closest("[inert]") && trigger.getClientRects().length > 0) trigger.focus({ preventScroll: true });
    disclosureFocus.current = null;
  }, [groups]);

  function changeTooltipOpen(itemId: string, open: boolean) {
    if (suppressTooltips || !collapsed || (open && navigationRef.current?.getClientRects().length === 0)) return;
    if (open && navigationRef.current) setTooltipSide(window.getComputedStyle(navigationRef.current).direction === "rtl" ? "left" : "right");
    setOpenItemId((current) => open ? itemId : current === itemId ? null : current);
  }

  return (
    <nav ref={navigationRef} className="pk-admin-navigation" data-grouped={groups.some(group => group.expanded !== undefined && group.onExpandedChange) || undefined} aria-label={label}
      onFocusCapture={event => { disclosureFocus.current = event.target; }}
      onBlurCapture={event => {
        if (event.relatedTarget !== null || !event.target.closest(".pk-admin-nav-disclosure[inert]")) disclosureFocus.current = null;
      }}>
      {groups.map((group, index) => {
        const disclosure = !!group.label && group.expanded !== undefined && !!group.onExpandedChange;
        const groupId = group.id ?? String(index);
        const listId = `${navigationId}-group-${groupId}`;
        const tooltipId = `group:${groupId}`;
        return (
        <div className="pk-admin-nav-group" key={groupId} data-collapsible={disclosure || undefined} data-active={group.items.some(item => item.id === activeItemId) || undefined}>
          {disclosure ? (
            <Tooltip open={collapsed && tooltipsEnabled && !suppressTooltips && openItemId === tooltipId} onOpenChange={(open) => changeTooltipOpen(tooltipId, open)}>
              <TooltipTrigger asChild>
                <button type="button" className="pk-admin-nav-group-trigger" aria-expanded={group.expanded} aria-controls={listId} aria-label={group.label} onClick={() => { setOpenItemId(null); group.onExpandedChange?.(!group.expanded); }}>
                  <span className="pk-admin-nav-icon" aria-hidden="true">{group.icon ?? <LayoutDashboardIcon />}</span>
                  <span className="pk-admin-nav-group-text">{group.label}</span>
                  <span className="pk-admin-nav-group-count" aria-hidden="true">{formatNumber(group.items.length)}</span>
                  <ChevronDownIcon className="pk-admin-nav-group-chevron" aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent side={tooltipSide}>{group.label}</TooltipContent>
            </Tooltip>
          ) : group.label ? <p className="pk-admin-nav-label">{group.label}</p> : null}
          <div className="pk-admin-nav-disclosure" data-expanded={disclosure ? group.expanded : undefined} aria-hidden={disclosure && !group.expanded || undefined} inert={disclosure && !group.expanded}>
          <div className="pk-admin-nav-disclosure-inner">
          <ul id={listId} className="pk-admin-nav-list" role="list">
            {group.items.map((item) => {
              const linkProps: AdminLinkProps = {
                href: item.href,
                className: "pk-admin-nav-link",
                "aria-label": item.label,
                ...(item.id === activeItemId ? { "aria-current": "page" as const } : {}),
                onClick: navigate,
                children: <><span className="pk-admin-nav-icon" aria-hidden="true">{item.icon ?? <CircleIcon />}</span><span className="pk-admin-nav-text">{item.label}</span>{item.end !== undefined && item.end !== null ? <span className="pk-admin-nav-end">{item.end}</span> : null}</>,
              };
              return <li key={item.id}><Tooltip open={collapsed && tooltipsEnabled && !suppressTooltips && openItemId === item.id} onOpenChange={(open) => changeTooltipOpen(item.id, open)}><TooltipTrigger asChild><NavLink {...linkProps} renderLink={renderLink} /></TooltipTrigger><TooltipContent side={tooltipSide}>{item.label}</TooltipContent></Tooltip></li>;
            })}
          </ul>
          </div>
          </div>
        </div>
        );
      })}
    </nav>
  );
}
