import { useEffect, useState } from "react";
import {
  AreaChart, Badge, BarChart, Button, ExportAction, Grid, LineChart, ReportingControls,
  SelectField, SemanticTable, Statistic, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow, TableScrollRegion,
  type ExportState,
} from "@evenkit/ui";
import { DashboardBlock } from "../../../registry/blocks/dashboard.js";
import {
  channelSeries, comparisonOptions, monthlyOrders, orderSeries, periodOptions,
  regionalOrders, sampleExport, unitOptions, weeklyOrders, type SampleQuery,
} from "./reporting-demo-data.js";
import "./reporting-preview.css";

function StatisticExample() {
  return <div className="reporting-preview">
    <div className="reporting-preview-heading"><h3>Weekly performance</h3><p>Sample data</p></div>
    <Grid columns={3} className="pk-statistic-group">
      <Statistic label="Completed orders" value={221} unit="orders" period="19–25 October 2026"
        comparison={{ text: "Up 12% from the previous week", direction: "up", tone: "positive" }} />
      <Statistic label="Failed deliveries" value={0} unit="deliveries" period="19–25 October 2026"
        comparison={{ text: "Down 3 deliveries from the previous week", direction: "down", tone: "positive" }} />
      <Statistic label="Average response time" value={null} unit="minutes" period="19–25 October 2026" missingLabel="Not measured for this period" />
    </Grid>
    <section className="reporting-preview-section" aria-label="Customer and support metrics">
    <div className="reporting-preview-heading"><h3>Customers and support</h3></div>
    <Grid columns={2} className="pk-statistic-group">
      <Statistic label="Repeat customers" value={32} unit="%" period="October 2026"
        comparison={{ text: "Unchanged from September 2026", direction: "unchanged" }} />
      <Statistic label="Outstanding support requests from distribution partners" value={18} unit="requests" period="25 October 2026"
        comparison={{ text: "Up 4 requests from yesterday", direction: "up", tone: "negative" }} />
    </Grid>
    </section>
    <section className="reporting-preview-section" aria-label="Statistic states"><h3>Loading and unavailable values</h3>
      <Grid columns={2} className="pk-statistic-group">
        <Statistic label="Net revenue" value={null} unit="EUR" period="October 2026" loading />
        <Statistic label="Delivery time" value={null} unit="hours" period="October 2026" error="Delivery times could not be loaded." />
      </Grid>
    </section>
  </div>;
}

function FrameExample() {
  const [state, setState] = useState("ready");
  const [short, setShort] = useState(false);
  const chartState = state === "reloading" ? "loading" : state;
  useEffect(() => {
    if (state !== "reloading") return;
    const timer = window.setTimeout(() => setState("ready"), 1800);
    return () => window.clearTimeout(timer);
  }, [state]);
  const data = state === "empty" ? [] : short ? weeklyOrders.slice(0, 2) : weeklyOrders;
  return <div className="reporting-preview">
    <LineChart title="Orders by day" description={state === "ready" ? short ? "Monday and Tuesday both exceeded the previous week." : "Wednesday was not reported. Thursday recorded zero orders." : undefined}
      unit="orders" categoryLabel="Day" period={short ? "19–20 October 2026" : "19–25 October 2026"} aggregation="Daily totals"
      data={data} series={orderSeries} loading={chartState === "loading"}
      {...(state === "error" ? { error: "The order report could not be loaded." } : {})} onRetry={() => setState("ready")} />
    <div className="reporting-preview-options">
      <div className="reporting-preview-field"><SelectField label="Chart state" value={chartState} onValueChange={setState} options={[
        { value: "ready", label: "Ready" }, { value: "loading", label: "Loading" },
        { value: "empty", label: "Empty" }, { value: "error", label: "Error" },
      ]} /></div>
      <Button variant="outline" onClick={() => setShort(current => !current)}>{short ? "Use full week" : "Use shorter period"}</Button>
      <Button variant="outline" aria-disabled={state === "reloading" || undefined} onClick={() => setState("reloading")}>Reload sample</Button>
    </div>
  </div>;
}

function LineExample() {
  return <div className="reporting-preview">
    <LineChart title="Orders by day" description="Sunday had the most reported orders, up from 34 the previous week to 46."
      unit="orders" categoryLabel="Day" period="19–25 October 2026" aggregation="Daily totals" data={weeklyOrders} series={orderSeries} />
    <AreaChart title="Daily order volume" description="Wednesday is unavailable. Thursday is a measured zero."
      unit="orders" categoryLabel="Day" period="19–25 October 2026" aggregation="Daily totals" data={weeklyOrders} series={orderSeries.slice(0, 1)} />
  </div>;
}

function BarExample() {
  return <div className="reporting-preview">
    <BarChart title="Orders by region" description="The Central region received the most direct and partner orders."
      unit="orders" categoryLabel="Region" period="October 2026" data={regionalOrders} series={channelSeries} orientation="horizontal" />
    <BarChart title="Orders by channel" description="The Southern region reported no direct orders or returns. Its partner count is missing."
      unit="orders" categoryLabel="Region" period="October 2026" data={regionalOrders} series={channelSeries} orientation="vertical" />
    <BarChart title="Stacked regional orders" description="Positive orders and negative returns stack on opposite sides of zero."
      unit="orders" categoryLabel="Region" period="October 2026" data={regionalOrders} series={channelSeries} orientation="horizontal" stacked />
    <BarChart title="Stacked channel totals" description="The Southern region includes zero orders and an unavailable partner count."
      unit="orders" categoryLabel="Region" period="October 2026" data={regionalOrders} series={channelSeries} orientation="vertical" stacked />
  </div>;
}

function ExportPreviewOptions({ state, onStateChange, href, disabled = false }: { state: ExportState; onStateChange: (state: ExportState) => void; href: string; disabled?: boolean }) {
  const [manual, setManual] = useState(false);
  useEffect(() => {
    if (manual || disabled || (state.status !== "preparing" && state.status !== "progress")) return;
    const timer = window.setTimeout(() => onStateChange({ status: "ready", href, fileName: "sample-report.csv" }), 1200);
    return () => window.clearTimeout(timer);
  }, [manual, disabled, state.status, onStateChange, href]);
  return <details className="reporting-preview-export" onToggle={event => setManual(event.currentTarget.open)}>
    <summary>Try export states</summary>
    <div className="reporting-preview-export-content">
    <p className="reporting-preview-note">Automatic completion pauses while these sample controls are open.</p>
    <div className="reporting-preview-actions">
      <Button variant="outline" size="sm" disabled={disabled} onClick={() => onStateChange({ status: "progress", value: 45 })}>Show progress</Button>
      <Button variant="outline" size="sm" disabled={disabled} onClick={() => onStateChange({ status: "ready", href, fileName: "sample-report.csv" })}>Complete export</Button>
      <Button variant="outline" size="sm" disabled={disabled} onClick={() => onStateChange({ status: "error", message: "The sample export failed. Retry or change the report." })}>Fail export</Button>
    </div>
    </div>
  </details>;
}

const initialQuery: SampleQuery = { period: "week", comparison: "previous", unit: "orders", region: "all" };

function ReportingExample() {
  const [query, setQuery] = useState(initialQuery);
  const [applied, setApplied] = useState(initialQuery);
  const [exportState, setExportState] = useState<ExportState>({ status: "idle" });
  const dirty = Object.keys(initialQuery).some(key => query[key as keyof SampleQuery] !== applied[key as keyof SampleQuery]);
  function change(key: keyof SampleQuery, value: string) {
    setQuery(current => ({ ...current, [key]: value }));
    setExportState({ status: "idle" });
  }
  const appliedPeriod = periodOptions.find(option => option.value === applied.period)?.label;
  const appliedUnit = unitOptions.find(option => option.value === applied.unit)?.label;
  return <div className="reporting-preview">
    <ReportingControls
      period={{ label: "Period", value: query.period, options: periodOptions, onValueChange: value => change("period", value) }}
      comparison={{ label: "Comparison", value: query.comparison, options: comparisonOptions, onValueChange: value => change("comparison", value) }}
      unit={{ label: "Unit", value: query.unit, options: unitOptions, onValueChange: value => change("unit", value) }}
      filters={<SelectField label="Region" controlSize="sm" value={query.region} onValueChange={value => change("region", value)} options={[{ value: "all", label: "All regions" }, { value: "central", label: "Central region" }]} />}
      dirty={dirty} onApply={() => { setApplied(query); setExportState({ status: "idle" }); }}
      onReset={() => { setQuery(initialQuery); setApplied(initialQuery); setExportState({ status: "idle" }); }}
      status={<bdi>Applied · {appliedPeriod} · {appliedUnit} · {applied.region === "all" ? "All regions" : "Central region"} · {applied.comparison === "previous" ? "Previous period" : "No comparison"}</bdi>} />
    <section className="reporting-preview-download" aria-label="Report download">
    <div className="reporting-preview-section"><h3>Sample CSV</h3><p className="reporting-preview-note">The download includes the first two {applied.period === "week" ? "days" : "weeks"} of the applied report.{applied.unit === "revenue" ? " Sample revenue uses €25 per order." : ""}</p></div>
    <ExportAction state={exportState} onPrepare={() => setExportState({ status: "preparing" })}
      onRetry={() => setExportState({ status: "preparing" })} onCancel={() => setExportState({ status: "idle" })} disabled={dirty} />
    </section>
    <ExportPreviewOptions state={exportState} onStateChange={setExportState} disabled={dirty}
      href={sampleExport(applied, (applied.period === "week" ? weeklyOrders : monthlyOrders).slice(0, 2))} />
  </div>;
}

function DashboardExample() {
  const [period, setPeriod] = useState("week");
  const [comparison, setComparison] = useState("previous");
  const [exportState, setExportState] = useState<ExportState>({ status: "idle" });
  const data = period === "week" ? weeklyOrders : monthlyOrders;
  const label = periodOptions.find(option => option.value === period)?.label ?? "";
  const total = data.reduce((sum, row) => sum + (row.values.current ?? 0), 0);
  const reported = data.filter(row => row.values.current !== null && row.values.current !== undefined).length;
  return <div className="reporting-preview">
    <DashboardBlock title="Order report" description="Orders received across the distribution network."
      controls={{
        period: { label: "Period", value: period, options: periodOptions, onValueChange: value => { setPeriod(value); setExportState({ status: "idle" }); } },
        comparison: { label: "Comparison", value: comparison, options: comparisonOptions, onValueChange: value => { setComparison(value); setExportState({ status: "idle" }); } },
        status: "Sample data · Choices apply immediately",
      }}
      statistics={[
        { id: "orders", label: "Reported orders", value: total, unit: "orders", period: label },
        { id: "coverage", label: "Reporting coverage", value: `${reported} of ${data.length}`, unit: period === "week" ? "days" : "periods", period: "Only reported values count toward the total" },
        { id: "returns", label: "Pending returns", value: 0, unit: "returns", period: "25 October 2026" },
      ]}
      chart={{ title: "Order history", description: "Totals include reported periods only.", unit: "orders", categoryLabel: period === "week" ? "Day" : "Period", period: label,
        aggregation: period === "week" ? "Daily totals" : "Weekly totals; last bucket has three days", data,
        series: comparison === "previous" ? orderSeries : orderSeries.slice(0, 1) }}
      exportAction={{ state: exportState, onPrepare: () => setExportState({ status: "preparing" }), onCancel: () => setExportState({ status: "idle" }), onRetry: () => setExportState({ status: "preparing" }) }}
      dataSection={<section className="reporting-preview-section" aria-label="Reporting coverage"><h3>Coverage by period</h3>
        <TableScrollRegion label="Order reporting coverage"><SemanticTable><TableCaption className="pk-visually-hidden">Order reporting coverage</TableCaption><TableHeader><TableRow><TableHead>Period</TableHead><TableHead align="end">Orders</TableHead><TableHead>Availability</TableHead></TableRow></TableHeader>
          <TableBody>{data.map(row => <TableRow key={row.id}><TableHead scope="row">{row.label}</TableHead><TableCell align="end">{row.values.current ?? "—"}</TableCell><TableCell><Badge size="sm" tone={row.values.current === null ? "warning" : "neutral"}>{row.values.current === null ? "Not reported" : "Reported"}</Badge></TableCell></TableRow>)}</TableBody>
        </SemanticTable></TableScrollRegion></section>}
      activity={{ label: "Report activity", timeZone: "Europe/Vienna", groups: [{ id: "today", label: "25 October 2026", events: [
        { id: "review", actor: "Alex Morgan", action: period === "week" ? "reviewed the weekly order report" : "reviewed the October report to date", timestamp: "2026-10-25T09:00:00Z" },
        { id: "missing", actor: "Nora Patel", action: period === "week" ? "requested the missing Wednesday totals" : "confirmed totals through 21 October", timestamp: "2026-10-25T08:15:00Z" },
      ] }] }} />
    <ExportPreviewOptions state={exportState} onStateChange={setExportState} href={sampleExport({ ...initialQuery, period, comparison }, data)} />
  </div>;
}

export function ReportingPreview({ id }: { id: string }) {
  if (id === "statistic") return <StatisticExample />;
  if (id === "chart-frame") return <FrameExample />;
  if (id === "line-chart") return <LineExample />;
  if (id === "bar-chart") return <BarExample />;
  if (id === "reporting-controls") return <ReportingExample />;
  if (id === "dashboard") return <DashboardExample />;
  return null;
}
