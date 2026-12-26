"use client";

import { useCallback, useEffect, useRef } from "react";

/** A completion may recover its initiating focus until the user chooses another target. */
export function useDeferredFocus() {
  const pending = useRef<{ cancel: () => void; restore: (target: HTMLElement | null) => void } | null>(null);
  const clear = useCallback(() => pending.current?.cancel(), []);
  const capture = useCallback((owner: HTMLElement) => {
    pending.current?.cancel();
    const document = owner.ownerDocument;
    const origin = document.activeElement;
    let valid = true;
    let lostToBody = false;
    const unavailable = () => origin instanceof HTMLElement && (!origin.isConnected || origin.matches(":disabled") || Boolean(origin.closest("[hidden], [inert]")));
    const rememberBlur = () => { if (valid && document.activeElement === document.body && unavailable()) lostToBody = true; };
    const release = () => {
      valid = false;
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onBlur);
      document.removeEventListener("pointerdown", release, true);
      document.removeEventListener("keydown", release, true);
      document.defaultView?.removeEventListener("blur", release);
      if (pending.current === operation) pending.current = null;
    };
    const onFocus = (event: FocusEvent) => { if (event.target !== origin && event.target !== document.body) release(); };
    const onBlur = (event: FocusEvent) => { if (event.target === origin) queueMicrotask(rememberBlur); };
    const operation = {
      cancel: release,
      restore: (target: HTMLElement | null) => {
        const active = document.activeElement;
        const owned = valid && (active === origin || (active === document.body && (lostToBody || unavailable())));
        release();
        if (owned && target?.isConnected) target.focus();
      },
    };
    pending.current = operation;
    // Register after the initiating keyboard/click event has finished bubbling.
    queueMicrotask(() => {
      if (!valid) return;
      rememberBlur();
      document.addEventListener("focusin", onFocus);
      document.addEventListener("focusout", onBlur);
      document.addEventListener("pointerdown", release, true);
      document.addEventListener("keydown", release, true);
      document.defaultView?.addEventListener("blur", release);
    });
  }, []);
  const restore = useCallback((target: HTMLElement | null) => pending.current?.restore(target), []);
  useEffect(() => clear, [clear]);
  return { capture, restore, clear };
}
