"use client";

import { type ReactNode } from "react";
import {
  ActivityTimeline, LocaleDirectionProvider, useComponentLabels, useLocaleDirection, ExportAction, LineChart, PageHeader, ReportingControls, Statistic,
  type ActivityTimelineProps, type ExportActionProps, type LineChartProps, type ReportingControlsProps, type StatisticProps,
} from "@evenkit/ui";

export interface DashboardBlockLabels { summary: string; activity: string }
declare module "@evenkit/ui" { interface KitMessageCatalog { dashboardBlock: DashboardBlockLabels } }
const defaultLabels: DashboardBlockLabels = { summary: "Report summary", activity: "Activity" };

export interface DashboardStatistic extends StatisticProps { id: string }

export interface DashboardBlockProps {
  title: string;
  description?: ReactNode;
  statistics: readonly DashboardStatistic[];
  controls: ReportingControlsProps;
  exportAction?: ExportActionProps;
  chart?: LineChartProps;
  activity?: ActivityTimelineProps;
  /** Compose a kit Table, DataTable or a domain-specific list in the host. */
  dataSection?: ReactNode;
  dir?: "ltr" | "rtl";
  labels?: Partial<DashboardBlockLabels>;
}

/** Editable source. The host owns datasets, definitions, queries, export jobs and URL lifetimes. */
export function DashboardBlock({ title, description, statistics, controls, exportAction, chart, activity, dataSection, dir: suppliedDirection, labels: overrides }: DashboardBlockProps) {
  const inheritedDirection = useLocaleDirection();
  const dir = suppliedDirection ?? inheritedDirection;
  const labels = useComponentLabels("dashboardBlock", defaultLabels, overrides);
  return <LocaleDirectionProvider dir={dir}><section className="pk-dashboard" aria-label={title} dir={dir}>
    <PageHeader headingAs="h2" title={title} {...(description === undefined ? {} : { description })} {...(exportAction ? { actions: <ExportAction {...exportAction} /> } : {})} />
    <ReportingControls {...controls} {...(suppliedDirection ? { dir: suppliedDirection } : {})} />
    {statistics.length ? <div className="pk-dashboard-statistics" role="group" aria-label={labels.summary}>
      {statistics.map(({ id, ...statistic }) => <Statistic key={id} {...statistic} />)}
    </div> : null}
    {chart ? <LineChart {...chart} /> : null}
    {dataSection || activity ? <div className="pk-dashboard-support">
      {dataSection ? <div className="pk-dashboard-section">{dataSection}</div> : null}
      {activity ? <div className="pk-dashboard-activity"><h3 className="pk-dashboard-support-heading">{activity.label ?? labels.activity}</h3><ActivityTimeline {...activity} /></div> : null}
    </div> : null}
  </section></LocaleDirectionProvider>;
}
