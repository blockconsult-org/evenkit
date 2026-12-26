"use client";

import { useCallback, useLayoutEffect, useMemo, useState, type RefObject } from "react";
import { foundation } from "@evenkit/tokens";
import { tableWindowIndices, tableWindowOffsets, type TableWindowItem } from "./table-window-model.js";
import type { DataTableVirtualization } from "./table-expansion.js";

export function useTableWindow({ items, scroll, options, pinnedIds, layoutKey }: {
  items: readonly TableWindowItem[];
  scroll: RefObject<HTMLDivElement | null>;
  options: DataTableVirtualization | undefined;
  pinnedIds: readonly string[];
  layoutKey: string;
}) {
  const [measurementVersion, setMeasurementVersion] = useState(0);
  const [viewport, setViewport] = useState({ top: 0, height: 440, width: 0 });
  const measurements = useMemo(() => new Map<string, number>(), [layoutKey, viewport.width]);
  const estimate = options?.estimatedRowHeight && Number.isFinite(options.estimatedRowHeight) && options.estimatedRowHeight > 0
    ? options.estimatedRowHeight : Number.parseFloat(foundation.table.rowHeight.default);
  const overscan = Number.isSafeInteger(options?.overscan) && options!.overscan! >= 0 ? Math.min(100, options!.overscan!) : 3;
  const offsets = useMemo(() => tableWindowOffsets(items, measurements, estimate), [items, measurements, estimate, measurementVersion]);
  const measure = useCallback((key: string, height: number) => {
    if (height > 0 && Math.abs((measurements.get(key) ?? 0) - height) > 0.5) {
      measurements.set(key, height); setMeasurementVersion(value => value + 1);
    }
  }, [measurements]);
  const headerHeight = useCallback(() => {
    const table = scroll.current?.querySelector("table");
    return (table?.caption?.getBoundingClientRect().height ?? 0) + (table?.tHead?.getBoundingClientRect().height ?? 0);
  }, [scroll]);
  const readViewport = useCallback(() => {
    const node = scroll.current;
    if (!node) return;
    const next = { top: Math.max(0, node.scrollTop - headerHeight()), height: node.clientHeight, width: node.clientWidth };
    setViewport(previous => previous.top === next.top && previous.height === next.height && previous.width === next.width ? previous : next);
  }, [scroll, headerHeight]);
  useLayoutEffect(() => {
    if (!options) return;
    const node = scroll.current;
    if (!node) return;
    let frame: number | undefined;
    const update = () => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => { frame = undefined; readViewport(); });
    };
    readViewport();
    node.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => { node.removeEventListener("scroll", update); observer.disconnect(); if (frame !== undefined) cancelAnimationFrame(frame); };
  }, [options !== undefined, scroll, readViewport]);
  // Remove measurements for records no longer present so long sessions do not retain every visited page.
  useLayoutEffect(() => {
    const keys = new Set(items.flatMap(item => [JSON.stringify([item.id, true]), JSON.stringify([item.id, false])]));
    for (const key of measurements.keys()) if (!keys.has(key)) measurements.delete(key);
    readViewport();
  }, [items, readViewport, measurements]);
  const indices = options ? tableWindowIndices(offsets, viewport.top, viewport.height, overscan,
    pinnedIds.map(id => items.findIndex(item => item.id === id))) : items.map((_, index) => index);
  function scrollTo(index: number) {
    if (!scroll.current || index < 0 || index >= items.length) return;
    scroll.current.scrollTop = headerHeight() + offsets[index]!;
    readViewport();
  }
  return { indices, offsets, measure, scrollTo };
}
