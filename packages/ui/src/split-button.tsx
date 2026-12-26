"use client";

import { forwardRef, useLayoutEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { Button, type ButtonProps } from "./button.js";
import { classes } from "./classes.js";
import { Spinner } from "./feedback.js";
import { ChevronDownIcon } from "./icons.js";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, type DropdownMenuContentProps } from "./overlays.js";
import { LocaleDirectionProvider, useLocaleDirection } from "./localization.js";

export interface SplitButtonProps extends Omit<ButtonProps, "shape" | "className" | "dir"> {
  menu: ReactNode;
  /** Accessible name for the separate menu trigger. */
  menuLabel: string;
  groupLabel?: string;
  className?: string;
  primaryClassName?: string;
  dir?: "ltr" | "rtl";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  menuContentProps?: Omit<DropdownMenuContentProps, "children" | "dir">;
}

/** Primary action and related menu retain separate native Tab stops. */
export const SplitButton = forwardRef<HTMLButtonElement, SplitButtonProps>(function SplitButton(
  { children, menu, menuLabel, groupLabel, className, primaryClassName, dir: suppliedDirection, open, defaultOpen = false, onOpenChange,
    menuContentProps, loading = false, disabled = false, fullWidth = false, variant = "primary", size = "md",
    onClick, "aria-disabled": ariaDisabled, "aria-busy": busy, ...props }, ref,
) {
  const scopeDirection = useLocaleDirection();
  const dir = suppliedDirection ?? scopeDirection;
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const [nativeDisabled, setNativeDisabled] = useState(false);
  const group = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const requestedOpen = open ?? localOpen;
  const blocked = disabled || nativeDisabled || loading || ariaDisabled === true || ariaDisabled === "true";
  const callbacks = useRef({ onOpenChange });
  callbacks.current = { onOpenChange };
  function changeOpen(next: boolean) {
    if (next && (blocked || trigger.current?.matches(":disabled"))) return;
    if (open === undefined) setLocalOpen(next);
    callbacks.current.onOpenChange?.(next);
  }
  useLayoutEffect(() => {
    if (blocked && requestedOpen) {
      if (open === undefined) setLocalOpen(false);
      callbacks.current.onOpenChange?.(false);
    }
  }, [blocked, requestedOpen, open]);
  useLayoutEffect(() => {
    const refresh = () => setNativeDisabled(trigger.current?.matches(":disabled") ?? false);
    refresh();
    const observer = new MutationObserver(refresh);
    let ancestor = trigger.current?.parentElement;
    while (ancestor) {
      if (ancestor instanceof HTMLFieldSetElement) observer.observe(ancestor, { attributes: true, attributeFilter: ["disabled"] });
      ancestor = ancestor.parentElement;
    }
    return () => observer.disconnect();
  }, [disabled]);
  function guardMenuEvent<Event extends SyntheticEvent>(handler?: (event: Event) => void) {
    return (event: Event) => {
      // Portalled items sit outside a disabled fieldset. Check before their handlers run,
      // including events dispatched in the same task as a native fieldset change.
      if (blocked || trigger.current?.matches(":disabled")) { event.preventDefault(); event.stopPropagation(); return; }
      handler?.(event);
    };
  }
  const { onCloseAutoFocus, onClickCapture, onPointerDownCapture, onPointerUpCapture, onKeyDownCapture, onKeyUpCapture, ...contentProps } = menuContentProps ?? {};
  return <LocaleDirectionProvider dir={dir}><span ref={group} role="group" aria-label={groupLabel} tabIndex={-1} className={classes("pk-split-button", className)}
    dir={dir} data-loading={loading || undefined} data-full-width={fullWidth || undefined}>
    <Button {...props} ref={ref} className={classes("pk-split-button-primary", primaryClassName)} variant={variant} size={size}
      disabled={disabled} aria-disabled={blocked || undefined} aria-busy={loading ? true : busy}
      onClick={event => { if (blocked) { event.preventDefault(); event.stopPropagation(); return; } onClick?.(event); }}>
      <span className="pk-split-button-primary-label">{children}</span>
      {loading ? <span className="pk-split-button-spinner" aria-hidden="true"><Spinner aria-hidden="true" /></span> : null}
    </Button>
    <DropdownMenu dir={dir} open={requestedOpen && !blocked} onOpenChange={changeOpen}>
      <DropdownMenuTrigger asChild>
        <Button ref={trigger} className="pk-split-button-trigger" variant={variant} size={size} shape="icon" type="button"
          disabled={disabled} aria-disabled={blocked || undefined} aria-label={menuLabel}
          onPointerDown={event => { if (blocked) event.preventDefault(); }}
          onKeyDown={event => { if (blocked && ["Enter", " ", "ArrowDown", "ArrowUp"].includes(event.key)) event.preventDefault(); }}>
          <ChevronDownIcon size="sm" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent {...contentProps} ref={content} align={contentProps.align ?? "end"}
        onClickCapture={guardMenuEvent(onClickCapture)} onPointerDownCapture={guardMenuEvent(onPointerDownCapture)}
        onPointerUpCapture={guardMenuEvent(onPointerUpCapture)} onKeyDownCapture={guardMenuEvent(onKeyDownCapture)}
        onKeyUpCapture={guardMenuEvent(onKeyUpCapture)}
        onCloseAutoFocus={event => {
          onCloseAutoFocus?.(event);
          if (event.defaultPrevented || !trigger.current?.matches(":disabled")) return;
          const active = trigger.current.ownerDocument.activeElement;
          if (active === trigger.current.ownerDocument.body || active === trigger.current || content.current?.contains(active)) {
            event.preventDefault(); group.current?.focus({ preventScroll: true });
          }
        }}>{menu}</DropdownMenuContent>
    </DropdownMenu>
  </span></LocaleDirectionProvider>;
});
