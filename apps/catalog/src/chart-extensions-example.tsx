"use client";

import { useState } from "react";
import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { DonutChart, Heatmap, ScatterPlot, Sparkline, type ChartDatum } from "@evenkit/ui";

const data: readonly ChartDatum[] = [
  { id: "mon", label: "Monday", values: { value: 12 } },
  { id: "tue", label: "Tuesday", values: { value: 0 } },
  { id: "wed", label: "Wednesday", values: { value: null } },
  { id: "thu", label: "Thursday", values: { value: 24 } },
  { id: "fri", label: "Friday", values: { value: 18 } },
];
export function ChartExtensionsExample() {
  const [state, setState] = useState("ready");
  const rows = state === "empty" ? [] : data;
  const shared = { loading: state === "loading", ...(state === "error" ? { error: "The report could not be loaded.", onRetry: () => setState("ready") } : {}) };
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, calc(var(--pk-space-16) * 7)), 1fr))", alignItems: "start", gap: "var(--pk-space-6)", minWidth: 0 }}>
    <header style={{ gridColumn: "1 / -1", display: "flex", flexWrap: "wrap", gap: "var(--pk-space-4)", alignItems: "center", justifyContent: "space-between", borderBottom: "var(--pk-border-width-hairline) solid var(--pk-color-border)", paddingBottom: "var(--pk-space-6)" }}><div><h2 style={{ margin: 0 }}>Team activity</h2><p style={{ marginBlock: "var(--pk-space-2) 0", color: "var(--pk-color-fg-muted)" }}>A sample weekly report · 16–20 November</p></div>
    <label style={{ display: "grid", gap: "var(--pk-space-2)", width: "var(--pk-layout-menu-min)", fontSize: "var(--pk-font-size-sm)" }}>Report state<select className="pk-select" value={state} onChange={event => setState(event.target.value)}><option value="ready">Ready</option><option value="loading">Loading</option><option value="empty">Empty</option><option value="error">Error</option></select></label></header>
    <DonutChart {...shared} title="Requests by channel" unit="requests" summary="Email accounts for half of the requests in this sample." series={{ id: "value", label: "Requests" }} data={state === "empty" ? [] : [
      { id: "email", label: "Email", values: { value: 50 } }, { id: "chat", label: "Chat", values: { value: 30 } }, { id: "phone", label: "Phone", values: { value: 20 } },
    ]} />
    <Sparkline {...shared} title="Completed reviews" unit="reviews" summary="Reviews peaked on Thursday. Wednesday was not measured." data={rows} series={{ id: "value", label: "Reviews" }} />
    <ScatterPlot {...shared} title="Effort and completion" xLabel="Effort (hours)" yLabel="Completed tasks" summary="This small sample does not establish a causal relationship." data={state === "empty" ? [] : [
      { id: "a", label: "Team A", x: 2, y: 8 }, { id: "b", label: "Team B", x: 5, y: 12 }, { id: "c", label: "Team C", x: 7, y: 9 }, { id: "d", label: "Team D", x: null, y: 3 },
    ]} />
    <Heatmap {...shared} title="Support coverage" unit="hours" valueLabel="Coverage" summary="Morning coverage is highest on Monday; Wednesday afternoon is unmeasured."
      rows={state === "empty" ? [] : [{ id: "am", label: "Morning" }, { id: "pm", label: "Afternoon" }]}
      columns={[{ id: "mon", label: "Mon" }, { id: "tue", label: "Tue" }, { id: "wed", label: "Wed" }]}
      cells={state === "empty" ? [] : [{ rowId: "am", columnId: "mon", value: 8 }, { rowId: "am", columnId: "tue", value: 4 }, { rowId: "am", columnId: "wed", value: 6 }, { rowId: "pm", columnId: "mon", value: 4 }, { rowId: "pm", columnId: "tue", value: 0 }]} />
  </div>;
}
