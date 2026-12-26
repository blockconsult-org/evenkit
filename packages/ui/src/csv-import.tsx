"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Button, ButtonLink } from "./button.js";
import { Input, Label } from "./field.js";
import { DataTable, type DataTableColumn } from "./data-table.js";
import { Badge, type BadgeTone } from "./feedback.js";
import { ChevronDownIcon, CircleAlertIcon, DownloadIcon, FileTextIcon, UploadIcon } from "./icons.js";
import { StepIndicator } from "./step-indicator.js";
import { classes } from "./classes.js";
import { CsvIssueError, csvIssueMessage, type CsvIssue, type CsvDetailedImportRow, csvErrorReport, parseCsv, pendingCsvRows, prepareCsvRowsDetailed, type CsvDuplicatePolicy, type CsvImportField, type CsvImportRow, type CsvParseLimits, type ParsedCsv } from "./csv-import-model.js";

import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection, type KitDirection } from "./localization.js";

export * from "./csv-import-model.js";
export interface CsvImportLabels {
  description: string; progress: string; upload: string; map: string; review: string; import: string; choose: string; uploadHint: string; file: string; reading: string;
  mapping: string; mappingHint: string; destination: string; sourceColumn: string; sampleValue: string; required: string; chooseColumn: string; omitColumn: string;
  duplicateRecords: string; duplicateSkip: string; duplicateError: string; duplicateAllow: string; duplicateHint: string; preview: string;
  results: string; reviewRows: string; total: string; imported: string; ready: string; attention: string; duplicates: string;
  busy: string; complete: string; readyTitle: string; noReady: string; busyHint: string; retryHint: string; reportHint: string; successHint: string; noReadyHint: string; invalidHint: string; readyHint: string;
  retry: string; importValid: string; cancelling: string; cancel: string; download: string; caption: string; empty: string; emptyHint: string; restart: string;
  sourceLine: string; status: string; errors: string; extraSourceCells: string;
  statusText: (status: CsvImportRow["status"]) => string; reportStatus: (status: CsvImportRow["status"]) => string;
  fileSummary: (rows: number, columns: number, locale: string) => string; fileHelp: (rows: number, bytes: number, locale: string) => string;
  loaded: (rows: number, locale: string) => string; previewReady: string; importing: string; stopping: string;
  finished: (cancelled: boolean, imported: number, remaining: number, locale: string) => string;
  mappingSummary: (mapped: number, fields: number, locked: boolean, locale: string) => string; sample: (value: string) => string;
  summary: (counts: { waiting: number; invalid: number; duplicates: number; imported: number; failed: number; skipped?: number }, locale: string) => string;
  remaining: (count: number, locale: string) => string; issue: (issue: CsvIssue, locale: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { csvImport: CsvImportLabels } }
const formatCount = (value: number, locale: string) => new Intl.NumberFormat(locale, { useGrouping: false }).format(value);
const defaultLabels: CsvImportLabels = {
  description: "Upload a CSV file, map its columns, then review and import the rows.", progress: "CSV import progress", upload: "Upload", map: "Map columns", review: "Review", import: "Import",
  choose: "Choose your CSV file", uploadHint: "Start with a spreadsheet exported as CSV.", file: "CSV file", reading: "Reading CSV…",
  mapping: "Column mapping", mappingHint: "Match each destination field to a column in your file.", destination: "Destination field", sourceColumn: "CSV column", sampleValue: "Sample value", required: " (required)", chooseColumn: "Choose a column", omitColumn: "Do not import",
  duplicateRecords: "Duplicate records", duplicateSkip: "Skip duplicates", duplicateError: "Report duplicates as errors", duplicateAllow: "Import duplicates", duplicateHint: "Choose how to handle records with the same matching key.", preview: "Preview rows",
  results: "Import results", reviewRows: "Review your rows", total: "Total rows", imported: "Imported", ready: "Ready to import", attention: "Need attention", duplicates: "Duplicates skipped",
  busy: "Import in progress", complete: "Import complete", readyTitle: "Import valid rows only", noReady: "No rows are ready to import",
  busyHint: "You can stop after the current row settles.", retryHint: "Retry picks up the remaining rows. Imported rows stay saved.", reportHint: "Download the report to review rows that were not imported.", successHint: "Every row was imported successfully.",
  noReadyHint: "Review the mapping or download the report to correct your source file.", invalidHint: "Valid rows can be imported now. Download the report to fix invalid rows.", readyHint: "Check the preview, then import the ready rows.",
  retry: "Retry remaining rows", importValid: "Import valid rows", cancelling: "Cancelling…", cancel: "Cancel import", download: "Download error report", caption: "CSV import rows", empty: "No rows to import", emptyHint: "Choose a CSV with at least one data row.", restart: "Start a new import",
  sourceLine: "Source line", status: "Status", errors: "Errors", extraSourceCells: "Extra source cells", statusText: status => statusText[status], reportStatus: status => status,
  fileSummary: (rows, columns, locale) => `${formatCount(rows, locale)} data ${rows === 1 ? "row" : "rows"} · ${formatCount(columns, locale)} source ${columns === 1 ? "column" : "columns"}`,
  fileHelp: (rows, bytes, locale) => `UTF-8, comma-separated, with a header row. Up to ${new Intl.NumberFormat(locale).format(rows)} rows and ${new Intl.NumberFormat(locale).format(Math.round(bytes / 1024))} KB.`,
  loaded: (rows, locale) => `${formatCount(rows, locale)} ${rows === 1 ? "row" : "rows"} loaded. Review the column mapping.`, previewReady: "Preview ready. Check the rows before importing.", importing: "Importing rows…", stopping: "Stopping after the current row settles…",
  finished: (cancelled, imported, remaining, locale) => `${cancelled ? "Import stopped." : "Import finished."} ${formatCount(imported, locale)} imported. ${formatCount(remaining, locale)} ${remaining === 1 ? "row remains" : "rows remain"} to import.`,
  mappingSummary: (mapped, fields, locked, locale) => `${formatCount(mapped, locale)} of ${formatCount(fields, locale)} fields mapped${locked ? " · Locked for this import" : ""}`, sample: value => `Sample: ${value || "—"}`,
  summary: (counts, locale) => `${formatCount(counts.waiting, locale)} ready to import · ${formatCount(counts.invalid, locale)} invalid · ${formatCount(counts.duplicates, locale)} ${counts.duplicates === 1 ? "duplicate" : "duplicates"} skipped · ${formatCount(counts.imported, locale)} imported · ${formatCount(counts.failed, locale)} failed or cancelled${counts.skipped ? ` · ${formatCount(counts.skipped, locale)} skipped by the importer` : ""}`,
  remaining: (count, locale) => `${formatCount(count, locale)} ${count === 1 ? "row still needs" : "rows still need"} to be imported`, issue: csvIssueMessage,
};
type ImportNotice = { kind: "loaded"; count: number } | { kind: "previewReady" | "importing" | "stopping" } | { kind: "finished"; cancelled: boolean; imported: number; remaining: number };
export interface CsvImportContext { signal: AbortSignal; /** Stable across retries of the same row. Host must enforce it at the commit boundary. */ idempotencyKey: string }
export type CsvImportResult = { status: "success" } | { status: "error" | "skipped"; message: string };
export interface CsvImportProps {
  title: string;
  /** Keep the schema stable for a session. Remount with a destination-specific React key to switch targets. */
  fields: readonly CsvImportField[];
  onImportRow: (row: CsvImportRow, context: CsvImportContext) => Promise<CsvImportResult>;
  duplicateKey?: (record: Readonly<Record<string, string>>) => string;
  existingKeys?: readonly string[];
  validateRow?: (record: Readonly<Record<string, string>>) => readonly string[];
  limits?: CsvParseLimits;
  className?: string;
  locale?: string;
  dir?: KitDirection;
  labels?: Partial<CsvImportLabels>;
}

const statusText: Record<CsvImportRow["status"], string> = {
  ready: "Ready", invalid: "Invalid", duplicate: "Duplicate skipped", importing: "Importing", success: "Imported", error: "Failed", cancelled: "Cancelled", skipped: "Skipped",
};
const statusTone: Record<CsvImportRow["status"], BadgeTone> = {
  ready: "accent", invalid: "danger", duplicate: "neutral", importing: "accent", success: "success", error: "danger", cancelled: "warning", skipped: "neutral",
};

export function CsvImport({ title, fields, onImportRow, duplicateKey, existingKeys, validateRow, limits, className, locale: suppliedLocale, dir: suppliedDirection, labels: overrides }: CsvImportProps) {
  const configuration = useLocale();
  const inheritedDirection = useLocaleDirection();
  const locale = suppliedLocale ?? configuration.locale;
  const dir = suppliedDirection ?? inheritedDirection;
  const labels = useComponentLabels("csvImport", defaultLabels, overrides);
  const issueMessage = useCallback((issue: CsvIssue) => {
    if (issue.code === "host") return issue.message.trim() ? issue.message : labels.issue({ code: "rowFailed" }, locale).trim() || csvIssueMessage({ code: "rowFailed" });
    return labels.issue(issue, locale).trim() || csvIssueMessage(issue);
  }, [labels, locale]);
  const [csv, setCsv] = useState<ParsedCsv | null>(null);
  const [filename, setFilename] = useState("");
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [mappingOpen, setMappingOpen] = useState(true);
  const [duplicatePolicy, setDuplicatePolicy] = useState<CsvDuplicatePolicy>("skip");
  const [rows, setRows] = useState<readonly CsvDetailedImportRow[] | null>(null);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState<CsvIssue | null>(null);
  const [notice, setNotice] = useState<ImportNotice | null>(null);
  const [downloadUrl, setDownloadUrl] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const importButtonRef = useRef<HTMLButtonElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const request = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const batchId = useRef("");
  const mounted = useRef(true);
  const id = useId();
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; generation.current += 1; request.current?.abort(); };
  }, []);
  const displayRows = useMemo(() => rows?.map(row => ({ ...row, messages: row.issues.map(issueMessage) })) ?? null, [rows, issueMessage]);
  const report = useMemo(() => csv && displayRows?.some(row => ["invalid", "duplicate", "error", "cancelled", "skipped"].includes(row.status))
    ? csvErrorReport(csv.headers, displayRows, { sourceLine: labels.sourceLine, extraSourceCells: labels.extraSourceCells, status: labels.status, errors: labels.errors, statusLabel: labels.reportStatus }) : "", [csv, displayRows, labels]);
  useEffect(() => {
    if (!report) { setDownloadUrl(""); return; }
    const url = URL.createObjectURL(new Blob([report], { type: "text/csv;charset=utf-8" }));
    setDownloadUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [report]);

  async function readFile(file: File | undefined) {
    if (!file || request.current) return;
    const current = ++generation.current;
    setReading(true);
    setError(null);
    setRows(null);
    setCsv(null);
    setStarted(false);
    setMappingOpen(true);
    setNotice(null);
    try {
      if (file.size > (limits?.maxBytes ?? 5 * 1024 * 1024)) throw new CsvIssueError({ code: "fileSize" });
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      if (!mounted.current || current !== generation.current) return;
      const parsed = parseCsv(text, limits);
      if (!parsed.rows.length) throw new CsvIssueError({ code: "noRows" });
      setCsv(parsed);
      setFilename(file.name);
      const guessed = Object.fromEntries(fields.map(field => [field.id, parsed.headers.find(header => [field.id.toLocaleLowerCase(locale), field.label.toLocaleLowerCase(locale)].includes(header.toLocaleLowerCase(locale))) ?? ""]));
      setMapping(guessed);
      batchId.current = crypto.randomUUID();
      setNotice({ kind: "loaded", count: parsed.rows.length });
    } catch (cause) {
      if (mounted.current && current === generation.current) setError(cause instanceof CsvIssueError ? cause.issue : { code: "read" });
    } finally {
      if (mounted.current && current === generation.current) setReading(false);
    }
  }
  function preview() {
    if (!csv || request.current) return;
    try {
      const prepared = prepareCsvRowsDetailed(csv, { fields, mapping, duplicatePolicy, ...(duplicateKey ? { duplicateKey } : {}), ...(existingKeys ? { existingKeys } : {}), ...(validateRow ? { validateRow } : {}) });
      setRows(prepared);
      setMappingOpen(false);
      setError(null);
      setNotice({ kind: "previewReady" });
      requestAnimationFrame(() => headingRef.current?.focus());
    } catch (cause) { setError(cause instanceof CsvIssueError ? cause.issue : cause instanceof Error && cause.message.trim() ? { code: "host", message: cause.message } : { code: "mapping" }); }
  }
  async function runImport() {
    if (!rows || request.current) return;
    const waiting = pendingCsvRows(rows);
    if (!waiting.length) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setCancelling(false);
    setStarted(true);
    setMappingOpen(false);
    setError(null);
    setNotice({ kind: "importing" });
    let current = rows;
    function update(id: string, status: CsvImportRow["status"], issues: readonly CsvIssue[]) {
      current = current.map(row => row.id === id ? { ...row, status, messages: issues.map(csvIssueMessage), issues } : row);
      if (mounted.current) setRows(current);
    }
    try {
      for (const row of waiting) {
        if (controller.signal.aborted || !mounted.current) break;
        update(row.id, "importing", []);
        try {
          const { id, line, record, source, status, messages } = row;
          const result = await onImportRow({ id, line, record, source, status, messages }, { signal: controller.signal, idempotencyKey: `${batchId.current}:${row.id}` });
          if (!mounted.current) return;
          if (!result || !["success", "error", "skipped"].includes(result.status) || result.status !== "success" && typeof result.message !== "string") throw new CsvIssueError({ code: "invalidResult" });
          // A successful commit remains successful even when Cancel was clicked during the request.
          update(row.id, result.status, result.status === "success" ? [] : result.message.trim() ? [{ code: "host", message: result.message }] : [{ code: "rowFailed" }]);
        } catch (cause) {
          if (!mounted.current) return;
          update(row.id, controller.signal.aborted ? "cancelled" : "error", [controller.signal.aborted ? { code: "cancelled" } : cause instanceof CsvIssueError ? cause.issue : cause instanceof Error && cause.message.trim() ? { code: "host", message: cause.message } : { code: "rowFailed" }]);
        }
      }
      if (!mounted.current) return;
      const imported = current.filter(row => row.status === "success").length;
      const retryable = pendingCsvRows(current).length;
      setNotice({ kind: "finished", cancelled: controller.signal.aborted, imported, remaining: retryable });
    } finally {
      if (mounted.current) {
        const document = headingRef.current?.ownerDocument;
        const active = document?.activeElement;
        const restoreFocus = active === document?.body || active === importButtonRef.current || active === cancelButtonRef.current;
        request.current = null; setBusy(false); setCancelling(false);
        if (restoreFocus) requestAnimationFrame(() => {
          if (!mounted.current) return;
          if (pendingCsvRows(current).length) importButtonRef.current?.focus();
          else headingRef.current?.focus();
        });
      }
    }
  }
  function cancel() {
    if (!request.current || request.current.signal.aborted) return;
    request.current.abort();
    setCancelling(true);
    setNotice({ kind: "stopping" });
  }
  function reset() {
    if (request.current) return;
    const current = ++generation.current;
    setCsv(null); setRows(null); setError(null); setNotice(null); setReading(false); setStarted(false); setFilename("");
    if (fileRef.current) fileRef.current.value = "";
    requestAnimationFrame(() => { if (mounted.current && generation.current === current) fileRef.current?.focus(); });
  }
  const columns: readonly DataTableColumn<CsvImportRow>[] = useMemo(() => [
    { id: "line", header: labels.sourceLine, align: "end", accessor: row => formatCount(row.line, locale), sortable: false },
    ...fields.map(field => ({ id: `field-${field.id}`, header: field.label, accessor: (row: CsvImportRow) => row.record[field.id] ?? "", sortable: false, overflow: "wrap" as const })),
    { id: "status", header: labels.status, accessor: row => labels.statusText(row.status), cell: row => <Badge tone={statusTone[row.status]} size="sm" dot>{labels.statusText(row.status)}</Badge>, sortable: false },
    { id: "errors", header: labels.errors, accessor: row => row.messages.join("; "), sortable: false, overflow: "wrap" },
  ], [fields, labels, locale]);
  const waiting = rows ? pendingCsvRows(rows).length : 0;
  const invalid = rows?.filter(row => row.status === "invalid").length ?? 0;
  const duplicates = rows?.filter(row => row.status === "duplicate").length ?? 0;
  const imported = rows?.filter(row => row.status === "success").length ?? 0;
  const failed = rows?.filter(row => row.status === "error" || row.status === "cancelled").length ?? 0;
  const skipped = rows?.filter(row => row.status === "skipped").length ?? 0;
  const attention = invalid + failed + skipped;
  const complete = started && !busy && waiting === 0;
  const currentStep = complete ? "complete" : started ? "import" : rows ? "review" : csv ? "mapping" : "upload";
  const mappedCount = fields.filter(field => mapping[field.id]).length;
  const noticeMessage = !notice ? "" : notice.kind === "loaded" ? labels.loaded(notice.count, locale) : notice.kind === "finished"
    ? labels.finished(notice.cancelled, notice.imported, notice.remaining, locale) : labels[notice.kind];
  return <LocaleDirectionProvider dir={dir}><section dir={dir} className={classes("pk-csv-import", className)} aria-label={title}>
    <header><h2>{title}</h2><p>{labels.description}</p></header>
    <StepIndicator aria-label={labels.progress} currentStep={currentStep} steps={[
      { id: "upload", label: labels.upload, ...(csv ? { status: "complete" as const } : {}) },
      { id: "mapping", label: labels.map, ...(rows ? { status: "complete" as const } : {}) },
      { id: "review", label: labels.review, ...(started ? { status: "complete" as const } : {}) },
      { id: "import", label: labels.import, ...(complete ? { status: "complete" as const } : {}) },
    ]} />
    <div className="pk-csv-upload" data-loaded={csv ? "" : undefined} data-locked={started || undefined}>
      <span className="pk-csv-file-icon" aria-hidden="true">{csv ? <FileTextIcon /> : <UploadIcon />}</span>
      <div className="pk-csv-file-copy"><strong>{csv ? <bdi>{filename}</bdi> : labels.choose}</strong><p>{csv ? labels.fileSummary(csv.rows.length, csv.headers.length, locale) : labels.uploadHint}</p></div>
      <div className="pk-csv-file-control"><Label htmlFor={`${id}-file`} className="pk-visually-hidden">{labels.file}</Label><Input ref={fileRef} id={`${id}-file`} type="file" accept=".csv,text/csv" disabled={busy || reading || started} aria-describedby={`${id}-file-help`} onChange={event => void readFile(event.target.files?.[0])} /></div>
      <p id={`${id}-file-help`} className="pk-csv-file-help">{labels.fileHelp(limits?.maxRows ?? 10_000, limits?.maxBytes ?? 5 * 1024 * 1024, locale)}</p>
    </div>
    <p role="status" className="pk-csv-notice">{reading ? labels.reading : noticeMessage}</p>
    {error && <div role="alert" className="pk-csv-error"><CircleAlertIcon size="sm" /><p>{issueMessage(error)}</p></div>}
    {csv && <>
      <details className="pk-csv-mapping-panel" open={mappingOpen} onToggle={event => setMappingOpen(event.currentTarget.open)}>
        <summary><span><strong>{labels.mapping}</strong><small>{labels.mappingSummary(mappedCount, fields.length, started, locale)}</small></span><ChevronDownIcon size="sm" /></summary>
        <fieldset disabled={busy || started} className="pk-csv-mapping"><legend className="pk-visually-hidden">{labels.mapping}</legend><p>{labels.mappingHint}</p>
          <div className="pk-csv-mapping-headings" aria-hidden="true"><span>{labels.destination}</span><span>{labels.sourceColumn}</span><span>{labels.sampleValue}</span></div>
          <div className="pk-csv-mapping-fields">{fields.map(field => {
            const sample = csv.rows[0]?.cells[csv.headers.indexOf(mapping[field.id] ?? "")];
            return <div className="pk-csv-mapping-field" key={field.id}><label><span>{field.label}{field.required ? <small>{labels.required}</small> : null}</span><select className="pk-select" aria-describedby={`${id}-sample-${field.id}`} value={mapping[field.id] ?? ""} onChange={event => { setMapping(previous => ({ ...previous, [field.id]: event.target.value })); setRows(null); setError(null); }}><option value="">{field.required ? labels.chooseColumn : labels.omitColumn}</option>{csv.headers.map(header => <option key={header} value={header}>{header}</option>)}</select></label><p id={`${id}-sample-${field.id}`} className="pk-csv-mapping-sample" title={sample}>{labels.sample(sample ?? "")}</p></div>;
          })}</div>
          {duplicateKey && <div className="pk-csv-duplicate"><label><span>{labels.duplicateRecords}</span><select className="pk-select" aria-describedby={`${id}-duplicate-help`} value={duplicatePolicy} onChange={event => { setDuplicatePolicy(event.target.value as CsvDuplicatePolicy); setRows(null); }}><option value="skip">{labels.duplicateSkip}</option><option value="error">{labels.duplicateError}</option><option value="allow">{labels.duplicateAllow}</option></select></label><p id={`${id}-duplicate-help`}>{labels.duplicateHint}</p></div>}
          <Button onClick={preview}>{labels.preview}</Button>
        </fieldset>
      </details>
      {rows && <div className="pk-csv-preview"><h3 ref={headingRef} tabIndex={-1}>{started ? labels.results : labels.reviewRows}</h3>
        <div className="pk-csv-summary" aria-hidden="true"><div><strong>{formatCount(rows.length, locale)}</strong><span>{labels.total}</span></div><div data-tone={started ? "success" : "accent"}><strong>{formatCount(started ? imported : waiting, locale)}</strong><span>{started ? labels.imported : labels.ready}</span></div><div data-tone={attention ? "danger" : undefined}><strong>{formatCount(attention, locale)}</strong><span>{labels.attention}</span></div><div><strong>{formatCount(duplicates, locale)}</strong><span>{labels.duplicates}</span></div></div>
        <p className="pk-visually-hidden">{labels.summary({ waiting, invalid, duplicates, imported, failed, skipped }, locale)}</p>
        <div className="pk-csv-next" data-state={busy ? "busy" : complete ? "complete" : failed || !waiting ? "attention" : "ready"}><div><strong>{busy ? labels.busy : started ? waiting ? labels.remaining(waiting, locale) : labels.complete : waiting ? labels.readyTitle : labels.noReady}</strong><p>{busy ? labels.busyHint : started ? waiting ? labels.retryHint : attention || duplicates ? labels.reportHint : labels.successHint : !waiting ? labels.noReadyHint : invalid ? labels.invalidHint : labels.readyHint}</p></div>
          <div className="pk-csv-actions">{!complete && <Button ref={importButtonRef} loading={busy} disabled={!waiting} onClick={() => void runImport()}>{started ? labels.retry : labels.importValid}</Button>}{busy && <Button ref={cancelButtonRef} variant="outline" onClick={cancel} disabled={cancelling}>{cancelling ? labels.cancelling : labels.cancel}</Button>}{downloadUrl && <ButtonLink variant="outline" href={downloadUrl} download="import-errors.csv" startIcon={<DownloadIcon size="sm" />}>{labels.download}</ButtonLink>}</div>
        </div>
        <DataTable data={displayRows ?? []} columns={columns} getRowId={row => row.id} caption={labels.caption} searchable={false} initialPageSize={10} emptyTitle={labels.empty} emptyDescription={labels.emptyHint} />
      </div>}
      <Button variant="ghost" disabled={busy} onClick={reset}>{labels.restart}</Button>
    </>}
  </section></LocaleDirectionProvider>;
}
