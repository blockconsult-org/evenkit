"use client";

import { ChartFrame } from "./chart-frame.js";
import { Points } from "./chart-plots.js";
import { chartColor, chartPaths, chartScale, chartValue, categoryPosition, defaultChartFormat } from "./chart-model.js";
import { classes } from "./classes.js";
import { chartLabels, type ChartDatum, type ChartProps, type ChartSeries } from "./chart-types.js";
import { donutSegments, finiteDomain, sparklineHitBand, validHeatmap, type HeatmapAxis, type HeatmapCell } from "./chart-extensions-model.js";
import { useComponentLabels, useLocale } from "./localization.js";

export interface ChartExtensionLabels {
  invalidDonut: string; total: string; selectedShare: string; categories: string;
  noMeasurement: string; latestMeasurement: string; notMeasured: string; selectedMeasurement: string;
  observations: string; incompletePairs: string; value: string; invalidHeatmap: string; heatmapScale: string;
  missingMeasurements: (count: number, locale: string) => string;
  cellLabel: (row: string, column: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { chartExtensions: ChartExtensionLabels } }
const extensionLabels: ChartExtensionLabels = {
  invalidDonut: "Donut values must be nonnegative, with at most 2,500 categories.", total: "Total", selectedShare: "Selected share", categories: "Categories",
  noMeasurement: "No measurement", latestMeasurement: "Latest measurement", notMeasured: "Not measured", selectedMeasurement: "Selected measurement",
  observations: "Observations", incompletePairs: "Incomplete pairs appear in the data table.", value: "Value", invalidHeatmap: "Use unique row, column, and cell IDs, known axes, and at most 2,500 cells.", heatmapScale: "Color intensity increases with the value. A dash means no measurement.",
  missingMeasurements: (count, locale) => `${defaultChartFormat(count, locale)} ${count === 1 ? "missing measurement" : "missing measurements"}. Gaps remain unconnected.`,
  cellLabel: (row, column) => `${row} / ${column}`,
};
interface ExtensionMessagesProps { extensionLabels?: Partial<ChartExtensionLabels> }

export type { HeatmapAxis, HeatmapCell } from "./chart-extensions-model.js";
export interface DonutChartProps extends Omit<ChartProps, "series">, ExtensionMessagesProps {
  series: ChartSeries;
  /** Describe the finding in words; the data table supplies exact values. */
  summary: string;
}

export function DonutChart({ series, data, summary, description, className, error, extensionLabels: overrides, ...props }: DonutChartProps) {
  const { locale } = useLocale();
  const labels = useComponentLabels("chartExtensions", extensionLabels, overrides);
  const chartText = useComponentLabels("charts", chartLabels, props.labels);
  const format = props.formatValue ?? ((value: number) => defaultChartFormat(value, locale));
  const values = data.map(row => chartValue(row.values[series.id]) ?? 0);
  const invalid = values.some(value => value < 0) || data.length > 2500;
  const segments = invalid ? [] : donutSegments(values);
  const total = values.reduce((sum, value) => sum + value, 0);
  const formatShare = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  return <ChartFrame {...props} data={data} series={[series]} className={classes("pk-donut-chart", className)}
    legend={null} description={description} summary={summary} error={error ?? (invalid ? labels.invalidDonut : undefined)}>
    {({ activeIndex, onActiveIndexChange, patternId }) => {
      const row = activeIndex === null ? undefined : data[activeIndex];
      const missing = row && chartValue(row.values[series.id]) === null;
      const value = activeIndex === null ? total > 0 ? format(total) : formatShare.format(0)
        : missing ? "—" : formatShare.format(segments[activeIndex]?.fraction ?? 0);
      const caption = activeIndex === null ? labels.total : missing ? labels.notMeasured : labels.selectedShare;
      return <div className="pk-donut-layout">
      <svg className="pk-donut-svg" viewBox="-112 -112 224 224" aria-hidden="true">
        <circle r="83" fill="none" className="pk-donut-track" strokeWidth="34" />
        {segments.map((segment, index) => <g key={data[index]?.id} style={{ color: `var(--pk-chart-series-${index % 6 + 1})` }}>
          <defs><pattern id={`${patternId}-slice-${index}`} width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="currentColor" />{index > 0 ? <path d={index % 2 ? "M0 8L8 0" : "M0 4H8"} className="pk-chart-pattern" /> : null}</pattern></defs>
          <path d={segment.path} fill={`url(#${patternId}-slice-${index})`} className="pk-donut-segment" data-active={index === activeIndex || undefined}
            onPointerMove={() => onActiveIndexChange(index)} onClick={() => onActiveIndexChange(index)} />
        </g>)}
        <text y="-4" textAnchor="middle" dominantBaseline="central" className="pk-donut-value" textLength={value.length > 6 ? 110 : undefined} lengthAdjust="spacingAndGlyphs">{value}</text>
        <text y="22" textAnchor="middle" className="pk-donut-caption" textLength={caption.length > 16 ? 110 : undefined} lengthAdjust="spacingAndGlyphs">{caption}</text>
      </svg>
      <ul className="pk-donut-legend" aria-label={labels.categories}>{data.map((row, index) => <li key={row.id} data-active={activeIndex === index || undefined}>
        <svg className="pk-donut-mark" viewBox="0 0 16 16" aria-hidden="true"><rect width="16" height="16" rx="3" fill={`url(#${patternId}-slice-${index})`} /></svg>
        <span>{row.label}</span><span className="pk-donut-metric"><bdi>{chartValue(row.values[series.id]) === null ? chartText.missing : format(values[index] ?? 0)}</bdi>{chartValue(row.values[series.id]) !== null ? <small><bdi>{formatShare.format(segments[index]?.fraction ?? 0)}</bdi></small> : null}</span>
      </li>)}</ul>
    </div>;}}
  </ChartFrame>;
}

export interface SparklineProps extends Omit<ChartProps, "series">, ExtensionMessagesProps { series: ChartSeries; summary: string }
export function Sparkline({ series, summary, description, data, className, extensionLabels: overrides, ...props }: SparklineProps) {
  const { locale } = useLocale();
  const labels = useComponentLabels("chartExtensions", extensionLabels, overrides);
  const format = props.formatValue ?? ((value: number) => defaultChartFormat(value, locale));
  const domain = finiteDomain(data.map(row => chartValue(row.values[series.id])));
  const path = chartPaths(data, series, domain).line;
  const latest = data.slice().reverse().find(row => chartValue(row.values[series.id]) !== null);
  const measured = data.filter(row => chartValue(row.values[series.id]) !== null).length;
  return <ChartFrame {...props} data={data} series={[series]} legend={null} description={description} summary={summary} className={classes("pk-sparkline", className)}>
    {({ activeIndex, onActiveIndexChange }) => {
      const selected = activeIndex === null ? latest : data[activeIndex];
      const value = selected ? chartValue(selected.values[series.id]) : null;
      return <div className="pk-sparkline-layout">
      <div className="pk-sparkline-metric"><strong><bdi>{value === null ? "—" : format(value)}</bdi></strong><span><bdi>{selected?.label ?? labels.noMeasurement}</bdi><small>{activeIndex === null ? labels.latestMeasurement : value === null ? labels.notMeasured : labels.selectedMeasurement}</small></span></div>
      <div className="pk-chart-svg-wrap">
      <svg viewBox="0 0 640 240" className="pk-sparkline-svg" preserveAspectRatio="none" aria-hidden="true" style={{ color: chartColor(series, 0) }}>
      {activeIndex !== null ? <line x1={categoryPosition(activeIndex, data.length)} x2={categoryPosition(activeIndex, data.length)} y1="0" y2="240" className="pk-extension-guide" /> : null}
      <path d={path} className="pk-chart-line" />
      {data.map((row, index) => {
        const [left, width] = sparklineHitBand(index, data.length);
        return <rect key={row.id} x={left} width={width} height="240" className="pk-chart-hit" onPointerMove={() => onActiveIndexChange(index)} onClick={() => onActiveIndexChange(index)} />;
      })}
    </svg>
    <Points data={data} series={[series]} domain={domain} activeIndex={activeIndex} />
    </div>
    <div className="pk-sparkline-range" aria-hidden="true"><bdi>{data[0]?.label}</bdi>{data.length > 1 ? <bdi>{data.at(-1)?.label}</bdi> : null}</div>
    {measured < data.length ? <p className="pk-chart-measurement-note">{labels.missingMeasurements(data.length - measured, locale)}</p> : null}
    </div>;}}
  </ChartFrame>;
}

export interface ScatterDatum { id: string; label: string; x: number | null; y: number | null }
export interface ScatterPlotProps extends Omit<ChartProps, "data" | "series" | "unit">, ExtensionMessagesProps {
  data: readonly ScatterDatum[];
  xLabel: string;
  yLabel: string;
  /** Put units in the axis labels when they differ (for example, "Time (ms)"). */
  summary: string;
}
export function ScatterPlot({ data, xLabel, yLabel, summary, description, className, extensionLabels: overrides, ...props }: ScatterPlotProps) {
  const { locale } = useLocale();
  const labels = useComponentLabels("chartExtensions", extensionLabels, overrides);
  const format = props.formatValue ?? ((value: number) => defaultChartFormat(value, locale));
  const plotted = data.filter(point => chartValue(point.x) !== null && chartValue(point.y) !== null);
  const xDomain = finiteDomain(plotted.map(point => point.x)), yDomain = finiteDomain(plotted.map(point => point.y));
  const rows: ChartDatum[] = data.map(point => ({ id: point.id, label: point.label, values: { x: point.x, y: point.y } }));
  const series: ChartSeries[] = [{ id: "x", label: xLabel, color: 1 }, { id: "y", label: yLabel, color: 2 }];
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(fraction => ({ fraction, label: format(yDomain[1] - fraction * (yDomain[1] - yDomain[0])) }));
  return <ChartFrame {...props} data={rows} series={series} unit="" legend={<span className="pk-scatter-legend"><span aria-hidden="true" />{labels.observations}</span>} description={description} summary={summary} className={classes("pk-scatter-plot", className)}>
    {({ activeIndex, onActiveIndexChange }) => <div className="pk-scatter-layout">
      <span className="pk-scatter-y">{yLabel}</span>
      <div className="pk-scatter-area" aria-hidden="true">
      <div className="pk-scatter-ticks" style={{ width: `min(25cqi, ${Math.max(...ticks.map(tick => tick.label.length))}ch)` }}>{ticks.map(tick => <span key={tick.fraction} title={tick.label} style={{ insetBlockStart: `${tick.fraction * 100}%` }}>{tick.label}</span>)}</div>
      <svg viewBox="8 8 624 224" className="pk-scatter-svg">
        <g className="pk-chart-grid">{ticks.map(({ fraction }) => <line key={fraction} x1="8" x2="632" y1={8 + fraction * 224} y2={8 + fraction * 224} />)}</g>
        {data.map((point, index) => chartValue(point.x) === null || chartValue(point.y) === null ? null : <g key={point.id}>
          {activeIndex === index ? <path d={`M8 ${chartScale(point.y ?? 0, yDomain)}H632M${chartScale(point.x ?? 0, xDomain, true)} 8V232`} className="pk-extension-guide" /> : null}
          <circle cx={chartScale(point.x ?? 0, xDomain, true)} cy={chartScale(point.y ?? 0, yDomain)} r={activeIndex === index ? 9 : 7} className="pk-scatter-point" data-active={activeIndex === index || undefined} />
          <circle cx={chartScale(point.x ?? 0, xDomain, true)} cy={chartScale(point.y ?? 0, yDomain)} r="16" className="pk-chart-hit" onPointerMove={() => onActiveIndexChange(index)} onClick={() => onActiveIndexChange(index)} />
        </g>)}
      </svg><div className="pk-scatter-x-ticks"><span>{format(xDomain[0])}</span><span>{format(xDomain[1])}</span></div>
      </div><span className="pk-scatter-x">{xLabel}</span>
      {data.some(point => chartValue(point.x) === null || chartValue(point.y) === null) ? <p className="pk-chart-measurement-note">{labels.incompletePairs}</p> : null}
    </div>}
  </ChartFrame>;
}

export interface HeatmapProps extends Omit<ChartProps, "data" | "series">, ExtensionMessagesProps {
  rows: readonly HeatmapAxis[];
  columns: readonly HeatmapAxis[];
  cells: readonly HeatmapCell[];
  summary: string;
  valueLabel?: string;
}
export function Heatmap({ rows, columns, cells, summary, valueLabel: suppliedValueLabel, description, error, className, extensionLabels: overrides, ...props }: HeatmapProps) {
  const { locale } = useLocale();
  const labels = useComponentLabels("chartExtensions", extensionLabels, overrides);
  const valueLabel = suppliedValueLabel ?? labels.value;
  const format = props.formatValue ?? ((value: number) => defaultChartFormat(value, locale));
  const valid = validHeatmap(rows, columns, cells);
  const lookup = new Map(cells.map(cell => [JSON.stringify([cell.rowId, cell.columnId]), chartValue(cell.value)]));
  const data: ChartDatum[] = valid ? rows.flatMap(row => columns.map(column => ({ id: JSON.stringify([row.id, column.id]), label: labels.cellLabel(row.label, column.label), values: { value: lookup.get(JSON.stringify([row.id, column.id])) ?? null } }))) : [];
  const domain = finiteDomain(data.map(row => row.values.value));
  return <ChartFrame {...props} data={data} series={[{ id: "value", label: valueLabel, color: 1 }]} legend={null} description={description} summary={summary}
    error={error ?? (!valid ? labels.invalidHeatmap : undefined)} className={classes("pk-heatmap", className)}>
    {({ activeIndex, onActiveIndexChange }) => <div className="pk-heatmap-layout">
      <div className="pk-heatmap-labels">{rows.map((row, index) => <span key={row.id} data-active={activeIndex !== null && Math.floor(activeIndex / columns.length) === index || undefined}>{row.label}</span>)}</div>
      <svg viewBox={`0 0 ${columns.length * 48} ${rows.length * 40}`} preserveAspectRatio="none" aria-hidden="true" className="pk-heatmap-svg">
        {data.map((row, index) => {
          const value = chartValue(row.values.value);
          return <g key={row.id} onPointerMove={() => onActiveIndexChange(index)} onClick={() => onActiveIndexChange(index)}>
            <rect x={(index % columns.length) * 48 + 2} y={Math.floor(index / columns.length) * 40 + 2} width="44" height="36" rx="3" className="pk-heatmap-cell" data-active={activeIndex === index || undefined} data-missing={value === null || undefined} fillOpacity={value === null ? 1 : 0.15 + 0.85 * (value - domain[0]) / (domain[1] - domain[0])} />
            {value === null ? <path d={`M${index % columns.length * 48 + 20} ${Math.floor(index / columns.length) * 40 + 20}h8`} className="pk-chart-line" /> : null}
          </g>;
        })}
      </svg><div className="pk-heatmap-columns">{columns.map((column, index) => <span key={column.id} dir="auto" data-active={activeIndex !== null && activeIndex % columns.length === index || undefined}>{column.label}</span>)}</div>
      <div className="pk-heatmap-scale"><div aria-hidden="true"><span>{format(domain[0])}</span><span className="pk-heatmap-gradient" /><span><bdi>{format(domain[1])}</bdi> <bdi>{props.unit}</bdi></span></div><p>{labels.heatmapScale}</p></div>
    </div>}
  </ChartFrame>;
}
