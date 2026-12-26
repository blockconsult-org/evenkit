import type { CatalogEntry } from "./catalog-types.js";

export const scheduleImageEntries: readonly CatalogEntry[] = [
  {
    id: "scheduler", name: "Scheduling and agenda", group: "Compositions",
    description: "Create, edit, and cancel bookings in day, week, month, and agenda views, with timezone conversion, bounded recurrence, and conflict checks.",
    tags: ["calendar", "scheduling", "agenda", "bookings", "timezone", "recurrence"],
    source: "Evenkit scheduling composition · Intl timezone conversion", sourceUrl: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat",
    usage: `"use client";
import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { useState } from "react";
import { applySchedulerChange, Scheduler, type SchedulerEvent } from "@evenkit/ui";

export function BookingCalendar() {
  const [events, setEvents] = useState<SchedulerEvent[]>([
    { id: "review", title: "Design review", start: "2026-11-19T09:00:00Z", end: "2026-11-19T10:00:00Z", timeZone: "Europe/Vienna" },
  ]);
  return <Scheduler events={events} initialDate="2026-11-19" defaultTimeZone="Europe/Vienna"
    onChange={async (change, { signal }) => {
      if (signal.aborted) return;
      setEvents(current => applySchedulerChange(current, change));
    }} />;
}
`,
  },
  {
    id: "image-editor", name: "Image editing", group: "Compositions",
    description: "Crop, zoom, rotate, reset, and export avatar or logo images with size constraints and keyboard or touch controls.",
    tags: ["image", "crop", "avatar", "logo", "rotate", "upload", "canvas"],
    source: "Evenkit canvas image editor · Blob output for upload adapters", sourceUrl: "https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob",
    usage: `"use client";
import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { useEffect, useState } from "react";
import { ImageEditor } from "@evenkit/ui";

export function AvatarEditor() {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return <>
    <ImageEditor kind="avatar" constraints={{ maxWidth: 512, maxHeight: 512, minWidth: 32, minHeight: 32 }}
      onExport={async ({ blob }, { signal }) => {
        if (!signal.aborted) setUrl(URL.createObjectURL(blob));
      }} />
    {url && <a href={url} download="avatar.png">Download avatar</a>}
  </>;
}
`,
  },
];
