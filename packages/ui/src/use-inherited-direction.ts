"use client";

import { useLayoutEffect, useState, type RefObject } from "react";
import type { KitDirection } from "./localization.js";

/** Keep directional keyboard controls in sync with a native HTML direction
 * boundary when the caller has not set a component or provider direction. */
export function useInheritedDirection(
  root: RefObject<HTMLElement | null>,
  supplied: KitDirection | undefined,
  source: "host" | "parent" = "host",
) {
  const [inherited, setInherited] = useState<KitDirection>();
  useLayoutEffect(() => {
    if (supplied) return;
    // Some primitives write dir on their own root, masking ancestor changes.
    const host = source === "parent" ? root.current?.parentElement : root.current;
    if (!host) return;
    const sync = () => setInherited(getComputedStyle(host).direction === "rtl" ? "rtl" : "ltr");
    sync();
    const observer = new MutationObserver(sync);
    for (let ancestor: HTMLElement | null = host; ancestor; ancestor = ancestor.parentElement) {
      observer.observe(ancestor, { attributeFilter: ["dir"] });
    }
    return () => observer.disconnect();
  }, [root, supplied, source]);
  return supplied ?? inherited;
}
