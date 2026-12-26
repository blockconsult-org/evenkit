"use client";

import { useCallback, useId, useRef, type ReactNode, type RefObject } from "react";
import { Button, ButtonLink } from "./button.js";
import { classes } from "./classes.js";
import { IconButton } from "./icon-button.js";
import { CircleAlertIcon, CircleCheckIcon, DownloadIcon, RotateCcwIcon, XIcon } from "./icons.js";
import { Progress } from "./selection-controls.js";
import { SelectField, type SelectOption } from "./select.js";
import { LocaleDirectionProvider, useComponentLabels, useLocaleDirection } from "./localization.js";

export interface ReportingLabels { label: string; apply: string; reset: string; updating: string; unapplied: string }
export interface ExportActionLabels { label: string; ready: string; preparingFile: string; preparing: string; retry: string; prepareAnother: string; cancel: string; download: string; progress: string }
declare module "./localization.js" { interface KitMessageCatalog { reporting: ReportingLabels; exportAction: ExportActionLabels } }
const reportingLabels: ReportingLabels = { label: "Reporting controls", apply: "Apply report", reset: "Reset report", updating: "Updating report…", unapplied: "Changes have not been applied." };
const exportLabels: ExportActionLabels = { label: "Export report", ready: "Your export is ready to download.", preparingFile: "Preparing your file…", preparing: "Preparing export…", retry: "Retry export", prepareAnother: "Prepare another export", cancel: "Cancel export", download: "Download export", progress: "Export progress" };

export interface ReportingSelection {
  label: string;
  value: string;
  options: readonly SelectOption[];
  onValueChange: (value: string) => void;
}

export interface ReportingControlsProps {
  period: ReportingSelection;
  comparison?: ReportingSelection;
  unit?: ReportingSelection;
  /** Compose additional kit fields here. Their values and application are host-owned. */
  filters?: ReactNode;
  onApply?: () => void;
  onReset?: () => void;
  dirty?: boolean;
  pending?: boolean;
  disabled?: boolean;
  status?: ReactNode;
  label?: string;
  labels?: Partial<ReportingLabels>;
  dir?: "ltr" | "rtl";
  className?: string;
}

/** Without onApply, selection changes are immediate. Queries and applied snapshots remain in the host. */
export function ReportingControls({ period, comparison, unit, filters, onApply, onReset, dirty = false, pending = false, disabled = false, status, label: suppliedLabel, labels: overrides, dir: suppliedDir, className }: ReportingControlsProps) {
  const labels = useComponentLabels("reporting", reportingLabels, overrides);
  const label = suppliedLabel ?? labels.label;
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const id = useId();
  return <LocaleDirectionProvider dir={dir}><div className={classes("pk-reporting-controls", className)} role="group" aria-label={label} dir={dir} data-pending={pending || undefined} data-dirty={dirty || undefined}>
    <fieldset className="pk-reporting-fields" disabled={disabled}>
      <legend className="pk-visually-hidden">{label}</legend>
      <SelectField {...period} controlSize="sm" disabled={disabled} {...(dir ? { dir } : {})} />
      {comparison ? <SelectField {...comparison} controlSize="sm" disabled={disabled} {...(dir ? { dir } : {})} /> : null}
      {unit ? <SelectField {...unit} controlSize="sm" disabled={disabled} {...(dir ? { dir } : {})} /> : null}
      {filters}
    </fieldset>
    {onApply || onReset ? <div className="pk-reporting-actions">
      {onApply ? <Button size="sm" aria-describedby={`${id}-status`} disabled={disabled} aria-disabled={pending || undefined} onClick={() => { if (!pending) onApply(); }}>{labels.apply}</Button> : null}
      {onReset ? <IconButton label={labels.reset} size="sm" variant="ghost" disabled={disabled} onClick={onReset}><RotateCcwIcon size="sm" /></IconButton> : null}
    </div> : null}
    <p id={`${id}-status`} className={classes("pk-reporting-status", !pending && !(dirty && onApply) && !status && "pk-visually-hidden")} role="status">{pending ? labels.updating : dirty && onApply ? labels.unapplied : status}</p>
  </div></LocaleDirectionProvider>;
}

export type ExportState =
  | { status: "idle" }
  | { status: "preparing"; message?: string }
  | { status: "progress"; value: number; message?: string }
  | { status: "ready"; href: string; fileName?: string; message?: string }
  | { status: "error"; message: string };

export interface ExportActionProps {
  state: ExportState;
  onPrepare: () => void;
  onCancel?: () => void;
  onRetry?: () => void;
  label?: string;
  labels?: Partial<ExportActionLabels>;
  dir?: "ltr" | "rtl";
  disabled?: boolean;
  className?: string;
}

function useExportFocusReturn(prepareRef: RefObject<HTMLButtonElement | null>) {
  const element = useRef<HTMLElement | null>(null);
  return useCallback((node: HTMLElement | null) => {
    const previous = element.current;
    if (!node && previous && previous.ownerDocument.activeElement === previous) prepareRef.current?.focus();
    element.current = node;
  }, [prepareRef]);
}

/** The host prepares files, cancels jobs, owns URLs and revokes object URLs after use. */
export function ExportAction({ state, onPrepare, onCancel, onRetry, label: suppliedLabel, labels: overrides, dir: suppliedDir, disabled = false, className }: ExportActionProps) {
  const labels = useComponentLabels("exportAction", exportLabels, overrides);
  const label = suppliedLabel ?? labels.label;
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const id = useId();
  const prepareRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useExportFocusReturn(prepareRef);
  const downloadRef = useExportFocusReturn(prepareRef);
  const pending = state.status === "preparing" || state.status === "progress";
  const action = state.status === "error" ? labels.retry : state.status === "ready" ? labels.prepareAnother : label;
  const progress = state.status === "progress" && Number.isFinite(state.value) ? Math.max(0, Math.min(100, state.value)) : undefined;
  const message = state.status === "idle" ? "" : state.message ?? (state.status === "ready" ? labels.ready : state.status === "progress" ? labels.preparingFile : labels.preparing);
  return <LocaleDirectionProvider dir={dir}><div className={classes("pk-export-action", className)} dir={dir} data-state={state.status} role="group" aria-label={label}>
    <div className="pk-export-buttons">
      <Button ref={prepareRef} aria-label={action} size="sm" variant={state.status === "ready" ? "ghost" : "outline"}
        startIcon={state.status === "error" || state.status === "ready" ? <RotateCcwIcon size="sm" /> : <DownloadIcon size="sm" />}
        disabled={disabled} aria-disabled={pending || undefined} aria-describedby={`${id}-status`}
        onClick={() => { if (!pending) (state.status === "error" ? onRetry ?? onPrepare : onPrepare)(); }}>
        {action}
      </Button>
      {pending && onCancel ? <IconButton ref={cancelRef} label={labels.cancel} variant="ghost" disabled={disabled} onClick={() => { prepareRef.current?.focus(); onCancel(); }}><XIcon size="sm" /></IconButton> : null}
      {state.status === "ready" ? <ButtonLink ref={downloadRef} size="sm" startIcon={<DownloadIcon size="sm" />} href={disabled ? undefined : state.href} download={state.fileName ?? true} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined}>{labels.download}</ButtonLink> : null}
    </div>
    <div className={classes("pk-export-feedback", !pending && !message && "pk-visually-hidden")}>
      {pending ? <Progress label={labels.progress} {...(progress === undefined ? {} : { value: progress })} /> : null}
      <p id={`${id}-status`} className="pk-export-status" role={state.status === "error" ? "alert" : "status"}>
        {state.status === "error" ? <CircleAlertIcon size="sm" animation="static" aria-hidden="true" /> : state.status === "ready" ? <CircleCheckIcon size="sm" animation="static" aria-hidden="true" /> : null}
        <span>{message}</span>
      </p>
    </div>
  </div></LocaleDirectionProvider>;
}
