import { useEffect, useRef, useState } from "react";
import { applySchedulerChange, Button, ButtonLink, CheckIcon, DownloadIcon, expandSchedulerEvents, formatFileSize, ImageEditor, Scheduler, SelectField, type SchedulerEvent } from "@evenkit/ui";

const sampleEvents: SchedulerEvent[] = [
  { id: "design-review", title: "Design review", start: "2026-11-19T09:00:00Z", end: "2026-11-19T10:00:00Z", timeZone: "Europe/Vienna" },
  { id: "project-sync", title: "Project sync", start: "2026-11-17T13:00:00Z", end: "2026-11-17T13:30:00Z", timeZone: "Europe/Vienna", recurrence: { frequency: "weekly", count: 4 } },
  { id: "office-hours", title: "Office hours", start: "2026-11-20T14:00:00Z", end: "2026-11-20T16:00:00Z", timeZone: "Europe/Vienna" },
];
const busyDayEvents: SchedulerEvent[] = [
  { id: "handoff", title: "Engineering handoff", start: "2026-11-19T10:30:00Z", end: "2026-11-19T11:00:00Z", timeZone: "Europe/Vienna" },
  { id: "research", title: "Research readout", start: "2026-11-19T13:00:00Z", end: "2026-11-19T14:00:00Z", timeZone: "Europe/Vienna" },
  { id: "planning", title: "Release planning", start: "2026-11-19T14:30:00Z", end: "2026-11-19T15:00:00Z", timeZone: "Europe/Vienna" },
  { id: "check-in", title: "Team check-in", start: "2026-11-19T15:30:00Z", end: "2026-11-19T16:00:00Z", timeZone: "Europe/Vienna" },
];
const scheduleKey = "evenkit.scheduler.demo.v1";
function readEvents(): SchedulerEvent[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(scheduleKey) ?? "null");
    if (Array.isArray(parsed) && parsed.length <= 100 && parsed.every(value => value && typeof value === "object" && typeof value.id === "string" && typeof value.title === "string" && typeof value.start === "string" && typeof value.end === "string" && typeof value.timeZone === "string")) {
      const events = parsed as SchedulerEvent[];
      expandSchedulerEvents(events); return events;
    }
  } catch { /* An invalid or inaccessible demo cache starts with the sample schedule. */ }
  return sampleEvents;
}

function ScheduleDemo() {
  const [events, setEvents] = useState(readEvents);
  const [failureArmed, setFailureArmed] = useState(false);
  const failNext = useRef(false);
  return <div style={{ display: "grid", gap: "var(--pk-space-4)" }}>
    <Scheduler events={events} initialDate="2026-11-19" today="2026-11-19" defaultTimeZone="Europe/Vienna" onChange={async (change, { signal }) => {
      await new Promise<void>(resolve => setTimeout(resolve, 250));
      if (signal.aborted) return;
      if (failNext.current) { failNext.current = false; setFailureArmed(false); throw new Error("The booking service is unavailable. Your event details are still here. Try saving again."); }
      const next = applySchedulerChange(events, change);
      localStorage.setItem(scheduleKey, JSON.stringify(next)); setEvents(next);
    }} />
    <div className="pk-scheduler-actions"><span style={{ color: "var(--pk-color-fg-muted)", fontSize: "var(--pk-font-size-xs)" }}>Example controls</span><Button size="sm" variant="ghost" onClick={() => setEvents(current => [...current, ...busyDayEvents.filter(event => !current.some(item => item.id === event.id))])}>Add sample bookings</Button><Button size="sm" variant="ghost" onClick={() => { failNext.current = true; setFailureArmed(true); }}>Fail next schedule save</Button><Button size="sm" variant="ghost" onClick={() => { localStorage.removeItem(scheduleKey); setEvents(sampleEvents); }}>Reset sample schedule</Button></div>
    {failureArmed && <p role="status">The next save will fail so you can try recovery.</p>}
  </div>;
}

function ImageDemo() {
  const [kind, setKind] = useState<"avatar" | "logo">("avatar");
  const [sample, setSample] = useState<Blob | null>(null);
  const [result, setResult] = useState<{ url: string; width: number; height: number; bytes: number } | null>(null);
  const [failureArmed, setFailureArmed] = useState(false);
  const failNext = useRef(false);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);
  function useSample() {
    const canvas = document.createElement("canvas"); canvas.width = 800; canvas.height = 600;
    const context = canvas.getContext("2d"); if (!context) return;
    const tokens = getComputedStyle(document.documentElement);
    context.fillStyle = tokens.getPropertyValue("--pk-color-accent-soft"); context.fillRect(0, 0, 800, 600);
    context.fillStyle = tokens.getPropertyValue("--pk-color-accent"); context.beginPath(); context.roundRect(180, 80, 440, 440, 80); context.fill();
    context.fillStyle = tokens.getPropertyValue("--pk-color-on-accent"); context.beginPath(); context.arc(400, 300, 120, 0, Math.PI * 2); context.fill();
    context.fillStyle = tokens.getPropertyValue("--pk-color-accent"); context.fillRect(400, 180, 120, 120);
    canvas.toBlob(blob => { if (blob) { setSample(blob); setResult(null); } }, "image/png");
  }
  return <div style={{ display: "grid", gap: "var(--pk-space-4)" }}>
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "end", gap: "var(--pk-space-3)" }}><div style={{ width: "var(--pk-layout-menu-min)", maxWidth: "100%" }}><SelectField label="Image purpose" controlSize="sm" value={kind} options={[{ value: "avatar", label: "Avatar" }, { value: "logo", label: "Logo" }]} onValueChange={value => { setKind(value as "avatar" | "logo"); setSample(null); setResult(null); }} /></div><Button size="sm" variant="outline" onClick={useSample}>Use sample image</Button></div>
    <ImageEditor kind={kind} contextKey={kind} source={sample} constraints={{ maxWidth: 512, maxHeight: 512, maxPixels: 262144, minWidth: 32, minHeight: 32 }} onExport={async (output, { signal }) => {
      await new Promise<void>(resolve => setTimeout(resolve, 500));
      if (signal.aborted) return;
      if (failNext.current) { failNext.current = false; setFailureArmed(false); throw new Error("The upload did not finish. Save again to retry the same crop."); }
      setResult({ url: URL.createObjectURL(output.blob), width: output.width, height: output.height, bytes: output.blob.size });
    }} />
    {result && <figure className="pk-image-editor-result"><img src={result.url} width={Math.min(96, result.width)} height={Math.round(Math.min(96, result.width) / result.width * result.height)} alt="Saved crop" /><figcaption><strong><CheckIcon aria-hidden="true" />Last saved image</strong><span dir="auto">{kind}.png · {formatFileSize(result.bytes, { base: 1024 })}</span><span dir="auto">{result.width} × {result.height} pixels</span><ButtonLink size="sm" variant="outline" startIcon={<DownloadIcon />} href={result.url} download={`${kind}.png`}>Download edited image</ButtonLink></figcaption></figure>}
    <div className="pk-image-editor-actions"><span style={{ alignSelf: "center", color: "var(--pk-color-fg-muted)", fontSize: "var(--pk-font-size-xs)" }}>Example controls</span><Button size="sm" variant="ghost" onClick={() => { failNext.current = true; setFailureArmed(true); }}>Fail next image save</Button></div>
    {failureArmed && <p role="status">The next upload will fail. The crop will remain available.</p>}
  </div>;
}

export function ScheduleImagePreview({ id }: { id: string }) {
  return id === "scheduler" ? <ScheduleDemo /> : <ImageDemo />;
}
