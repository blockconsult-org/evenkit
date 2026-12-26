"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "./button.js";
import { classes } from "./classes.js";
import { SemanticTable, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow, TableScrollRegion } from "./data-workflows.js";
import { ChevronDownIcon, Table2Icon } from "./icons.js";
import { chartColor, chartValue, defaultChartFormat, hasChartData, seriesDashes, seriesPatterns, validChartData } from "./chart-model.js";
import { chartLabels, type ChartDatum, type ChartProps, type ChartSeries, type ChartMessages } from "./chart-types.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";

export type { ChartMessages } from "./chart-types.js";
declare module "./localization.js" { interface KitMessageCatalog { charts: ChartMessages } }

export interface ChartLegendProps { series: readonly ChartSeries[]; label?: string; variant?: "line" | "bar" }
export function ChartLegend({ series, label: suppliedLabel, variant = "line" }: ChartLegendProps) {
  const text = useComponentLabels("charts", chartLabels);
  const label = suppliedLabel ?? text.legend;
  const dir = useLocaleDirection();
  const id = useId().replace(/:/g, "");
  return <ul className="pk-chart-legend" aria-label={label} dir={dir}>{series.map((item, index) => <li key={item.id}>
    <svg viewBox="0 0 32 16" className="pk-chart-swatch" aria-hidden="true" style={{ color: chartColor(item, index) }}>
      {variant === "bar" ? <><defs><pattern id={`${id}-${index}`} width={8} height={8} patternUnits="userSpaceOnUse"><rect width={8} height={8} fill="currentColor" />{index ? <path d={seriesPatterns[index]} className="pk-chart-pattern" /> : null}</pattern></defs><rect y={2} width={32} height={12} rx={2} fill={`url(#${id}-${index})`} /></> : <><path d="M0 8H32" stroke="currentColor" strokeWidth="2" strokeDasharray={seriesDashes[index]} /><path className="pk-chart-legend-point" d={index % 3 === 1 ? "M12 4H20V12H12Z" : index % 3 === 2 ? "M16 3L21 8L16 13L11 8Z" : "M20 8a4 4 0 1 1-8 0a4 4 0 1 1 8 0"} /></>}
    </svg><span>{item.label}</span>
  </li>)}</ul>;
}
export interface ChartTooltipProps {
  datum: ChartDatum;
  series: readonly ChartSeries[];
  unit: string;
  id?: string;
  formatValue?: (value: number) => string;
  missingLabel?: string;
  announce?: boolean;
}
export function ChartTooltip({ datum, series, unit, id, formatValue: suppliedFormatValue, missingLabel: suppliedMissingLabel, announce = false }: ChartTooltipProps) {
  const { locale } = useLocale();
  const dir = useLocaleDirection();
  const text = useComponentLabels("charts", chartLabels);
  const formatValue = suppliedFormatValue ?? ((value: number) => defaultChartFormat(value, locale));
  const missingLabel = suppliedMissingLabel ?? text.missing;
  return <div id={id} className="pk-chart-tooltip" dir={dir} role="tooltip" aria-live={announce ? "polite" : "off"} aria-atomic="true">
    <strong>{datum.label}</strong><dl>{series.map((item, index) => {
      const value = chartValue(datum.values[item.id]);
      return <div key={item.id}><dt><span className="pk-chart-tooltip-mark" aria-hidden="true" style={{ background: chartColor(item, index) }} />{item.label}</dt><dd>{value === null ? missingLabel : <><bdi dir="auto">{formatValue(value)}</bdi> <span><bdi dir="auto">{unit}</bdi></span></>}</dd></div>;
    })}</dl>
  </div>;
}
export interface ChartDataTableProps {
  title: string;
  unit: string;
  categoryLabel?: string;
  data: readonly ChartDatum[];
  series: readonly ChartSeries[];
  formatValue?: (value: number) => string;
  missingLabel?: string;
  labels?: Partial<ChartMessages>;
}
export function ChartDataTable({ title, unit, categoryLabel: suppliedCategoryLabel, data, series, formatValue: suppliedFormatValue, missingLabel: suppliedMissingLabel, labels }: ChartDataTableProps) {
  const { locale } = useLocale();
  const dir = useLocaleDirection();
  const text = useComponentLabels("charts", chartLabels, labels);
  const formatValue = suppliedFormatValue ?? ((value: number) => defaultChartFormat(value, locale));
  const missingLabel = suppliedMissingLabel ?? text.missing;
  const categoryLabel = suppliedCategoryLabel ?? text.category;
  return <TableScrollRegion dir={dir} label={text.tableLabel(title)} className="pk-chart-table-region"><SemanticTable density="compact">
    <TableCaption>{text.tableCaption(title, unit)}</TableCaption>
    <TableHeader><TableRow><TableHead>{categoryLabel}</TableHead>{series.map(item => <TableHead key={item.id} align="end">{text.seriesHeading(item.label, unit)}</TableHead>)}</TableRow></TableHeader>
    <TableBody>{data.map(row => <TableRow key={row.id}><TableHead scope="row">{row.label}</TableHead>{series.map(item => {
      const value = chartValue(row.values[item.id]);
      return <TableCell key={item.id} align="end">{value === null ? missingLabel : <bdi dir="auto">{formatValue(value)}</bdi>}</TableCell>;
    })}</TableRow>)}</TableBody>
  </SemanticTable></TableScrollRegion>;
}
export interface ChartFrameRenderProps {
  activeIndex: number | null;
  onActiveIndexChange: (index: number | null) => void;
  patternId: string;
}
export interface ChartFrameProps extends ChartProps {
  children: ReactNode | ((props: ChartFrameRenderProps) => ReactNode);
  legendVariant?: "line" | "bar";
  /** A finding about the plotted data. Unlike description, it only appears with measurements. */
  summary?: string;
  /** Replace the series legend when marks encode categories or coordinate pairs. Null hides it. */
  legend?: ReactNode;
}
export function ChartFrame({ title, description, summary, unit, categoryLabel: suppliedCategoryLabel, period, aggregation, data, series, loading = false, error, onRetry, formatValue: suppliedFormatValue, labels, children, legendVariant = "line", legend, className, ...props }: ChartFrameProps) {
  const { locale } = useLocale();
  const inheritedDir = useLocaleDirection();
  const dir = props.dir ?? inheritedDir;
  const text = useComponentLabels("charts", chartLabels, labels);
  const categoryLabel = suppliedCategoryLabel ?? text.category;
  const formatValue = suppliedFormatValue ?? ((value: number) => defaultChartFormat(value, locale));
  const id = useId();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const interaction = useRef<HTMLDivElement>(null);
  const recoverFocus = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    return () => { if (node.contains(node.ownerDocument.activeElement)) interaction.current?.focus(); };
  }, []);
  useEffect(() => {
    if (activeId === null) return;
    const document = interaction.current?.ownerDocument;
    const dismiss = (event: KeyboardEvent) => { if (event.key === "Escape") setActiveId(null); };
    document?.addEventListener("keydown", dismiss);
    return () => document?.removeEventListener("keydown", dismiss);
  }, [activeId]);
  const invalid = !validChartData(data, series);
  const failed = error !== null && error !== undefined && error !== false;
  const ready = !loading && !failed && !invalid;
  const hasData = ready && hasChartData(data, series);
  const activeIndex = activeId === null || !hasData ? null : Math.max(0, data.findIndex(row => row.id === activeId));
  const active = activeIndex === null ? undefined : data[activeIndex];
  const select = (index: number | null) => setActiveId(index === null ? null : data[index]?.id ?? null);
  return <LocaleDirectionProvider dir={dir}><figure {...props} dir={dir} className={classes("pk-chart-frame", className)} aria-labelledby={`${id}-title`} aria-busy={loading || undefined}>
    <figcaption className="pk-chart-caption"><div className="pk-chart-caption-header"><div className="pk-chart-heading"><h3 id={`${id}-title`}>{title}</h3>
        {description || (hasData && summary) ? <div className="pk-chart-description">{description}{hasData && summary ? <p>{summary}</p> : null}</div> : null}
      </div>
      {period || aggregation || unit ? <p className="pk-chart-context">{period ? <span className="pk-chart-period"><bdi dir="auto">{period}</bdi></span> : null}{aggregation ? <span><bdi dir="auto">{aggregation}</bdi></span> : null}{unit ? <span className="pk-chart-unit"><bdi dir="auto">{unit}</bdi></span> : null}</p> : null}
      </div>{hasData && legend !== null ? <div className="pk-chart-caption-meta">
        {legend !== undefined ? legend : <ChartLegend series={series} label={text.legend} variant={legendVariant} />}
      </div> : null}
    </figcaption>
    {hasData ? <p className="pk-chart-instructions pk-visually-hidden" id={`${id}-instructions`}>{text.instructions}</p> : null}
    <div className="pk-chart-inspectable" onPointerLeave={event => { if (!focused && event.pointerType !== "touch") select(null); }}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) { setFocused(false); select(null); } }}>
      <div ref={interaction} className="pk-chart-interaction" role="group" tabIndex={hasData ? 0 : -1} aria-label={text.chartLabel(title)} aria-describedby={hasData ? `${id}-instructions${active ? ` ${id}-tooltip` : ""}` : `${id}-status`}
        aria-keyshortcuts={hasData ? "ArrowLeft ArrowRight ArrowUp ArrowDown Home End Escape" : undefined}
        onFocus={() => { if (activeId === null && hasData) select(0); }}
        onKeyDown={event => {
          if (!hasData) return;
          let next: number | null;
          const current = activeIndex ?? 0;
          if (event.key === "ArrowRight" || event.key === "ArrowDown") next = activeIndex === null ? 0 : Math.min(data.length - 1, current + 1);
          else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = Math.max(0, current - 1);
          else if (event.key === "Home") next = 0;
          else if (event.key === "End") next = data.length - 1;
          else if (event.key === "Escape") next = null;
          else return;
          event.preventDefault(); select(next);
        }}>
        <div id={`${id}-status`} className="pk-chart-status" role={failed || invalid ? "alert" : "status"}>
          {loading ? text.loading : invalid ? text.invalid : failed ? error : !hasData ? text.empty : null}
          {!loading && failed && onRetry ? <Button ref={recoverFocus} variant="outline" size="sm" onClick={onRetry}>{text.retry}</Button> : null}
        </div>
        {hasData ? typeof children === "function" ? children({ activeIndex, onActiveIndexChange: select, patternId: id.replace(/:/g, "") }) : children : null}
      </div>
      {active ? <div ref={recoverFocus} className="pk-chart-inspector" role="group" aria-labelledby={`${id}-title`} tabIndex={0}
        data-side={activeIndex !== null && activeIndex >= data.length / 2 ? "left" : "right"}
        onKeyDown={event => {
          if (event.key !== "Escape") return;
          event.preventDefault(); event.stopPropagation();
          interaction.current?.focus({ preventScroll: true });
          select(null);
        }}><ChartTooltip id={`${id}-tooltip`} datum={active} series={series} unit={unit} formatValue={formatValue} missingLabel={text.missing} announce={focused} /></div> : null}
    </div>
    {ready && data.length > 0 && series.length > 0 ? <details ref={recoverFocus} className="pk-chart-data"><summary><span className="pk-chart-data-label"><Table2Icon size="sm" animation="static" />{text.showTable}</span><ChevronDownIcon size="sm" animation="static" className="pk-chart-disclosure-icon" /></summary>
      <ChartDataTable title={title} unit={unit} categoryLabel={categoryLabel} data={data} series={series} formatValue={formatValue} missingLabel={text.missing} labels={text} />
    </details> : null}
  </figure></LocaleDirectionProvider>;
}
