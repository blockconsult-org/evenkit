export interface CsvParseLimits { maxBytes?: number; maxRows?: number; maxColumns?: number; maxCellLength?: number }
export interface CsvSourceRow { line: number; cells: readonly string[] }
export interface ParsedCsv { headers: readonly string[]; rows: readonly CsvSourceRow[] }
export interface CsvImportField {
  id: string;
  label: string;
  required?: boolean;
  validate?: (value: string, record: Readonly<Record<string, string>>) => string | undefined;
}
export type CsvDuplicatePolicy = "skip" | "error" | "allow";
export type CsvRowStatus = "ready" | "invalid" | "duplicate" | "importing" | "success" | "error" | "cancelled" | "skipped";
export interface CsvImportRow {
  id: string;
  line: number;
  record: Readonly<Record<string, string>>;
  source: readonly string[];
  status: CsvRowStatus;
  messages: readonly string[];
}

export type CsvIssue =
  | { code: "limits" | "empty" | "headers" | "fields" | "mappingDuplicate" | "fileSize" | "noRows" | "read" | "mapping" | "invalidResult" | "cancelled" | "rowFailed" }
  | { code: "bytes" | "rows"; maximum: number }
  | { code: "columns" | "cellLength"; line: number; maximum: number }
  | { code: "quote" | "unclosed"; line: number }
  | { code: "mappingRequired" | "mappingMissing" | "required"; field: string }
  | { code: "columnCount"; expected: number; found: number }
  | { code: "fieldValidation"; field: string; message: string }
  | { code: "duplicate"; skipped: boolean }
  | { code: "host"; message: string };
export function csvIssueMessage(issue: CsvIssue): string {
  switch (issue.code) {
    case "limits": return "CSV limits must be positive integers.";
    case "bytes": return `The CSV exceeds the ${issue.maximum}-byte limit.`;
    case "columns": return `Line ${issue.line} exceeds the ${issue.maximum}-column limit.`;
    case "rows": return `The CSV exceeds the ${issue.maximum}-row limit.`;
    case "quote": return `Unexpected character after a quote on line ${issue.line}.`;
    case "cellLength": return `A field on line ${issue.line} exceeds the ${issue.maximum}-character limit.`;
    case "unclosed": return `Unclosed quoted field on line ${issue.line}.`;
    case "empty": return "The CSV is empty. Include a header row and at least one data row.";
    case "headers": return "CSV headers must be nonempty and unique.";
    case "fields": return "Import fields need unique, nonempty IDs.";
    case "mappingDuplicate": return "Map each source column to at most one field.";
    case "mappingRequired": return `Map a column to ${issue.field}.`;
    case "mappingMissing": return `The source column for ${issue.field} is missing.`;
    case "columnCount": return `Expected ${issue.expected} columns; found ${issue.found}.`;
    case "required": return `${issue.field} is required.`;
    case "fieldValidation": return `${issue.field}: ${issue.message}`;
    case "duplicate": return issue.skipped ? "Duplicate skipped." : "Duplicate record.";
    case "fileSize": return "The file is too large for this import.";
    case "noRows": return "The CSV has headers but no data rows.";
    case "read": return "The CSV could not be read.";
    case "mapping": return "The column mapping could not be validated.";
    case "invalidResult": return "The import service returned an invalid row result.";
    case "cancelled": return "The request was cancelled. Retry uses the same import key.";
    case "rowFailed": return "The row could not be imported.";
    case "host": return issue.message;
  }
}
export class CsvIssueError extends Error {
  readonly issue: CsvIssue;
  constructor(issue: CsvIssue) { super(csvIssueMessage(issue)); this.name = "CsvIssueError"; this.issue = issue; }
}
export interface CsvDetailedImportRow extends CsvImportRow { issues: readonly CsvIssue[] }

function positiveLimit(value: number | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  if (!Number.isSafeInteger(value) || value < 1) throw new CsvIssueError({ code: "limits" });
  return value;
}

/** Comma-separated UTF-8 CSV, with quoted commas, escaped quotes and multiline fields. */
export function parseCsv(input: string, limits: CsvParseLimits = {}): ParsedCsv {
  const maxBytes = positiveLimit(limits.maxBytes, 5 * 1024 * 1024);
  const maxRows = positiveLimit(limits.maxRows, 10_000);
  const maxColumns = positiveLimit(limits.maxColumns, 100);
  const maxCellLength = positiveLimit(limits.maxCellLength, 100_000);
  if (new TextEncoder().encode(input).length > maxBytes) throw new CsvIssueError({ code: "bytes", maximum: maxBytes });
  const text = input.replace(/^\uFEFF/, "");
  const rows: CsvSourceRow[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let closedQuote = false;
  let line = 1;
  let rowLine = 1;
  function pushCell() {
    if (cells.length >= maxColumns) throw new CsvIssueError({ code: "columns", line: rowLine, maximum: maxColumns });
    cells.push(cell);
    cell = "";
    closedQuote = false;
  }
  function pushRow() {
    pushCell();
    if (cells.length > 1 || cells.some(value => value !== "")) {
      if (rows.length >= maxRows + 1) throw new CsvIssueError({ code: "rows", maximum: maxRows });
      rows.push({ line: rowLine, cells });
    }
    cells = [];
  }
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') { cell += '"'; index += 1; }
        else { quoted = false; closedQuote = true; }
      } else {
        cell += char;
        if (char === "\n" || char === "\r" && text[index + 1] !== "\n") line += 1;
      }
    } else if (char === ",") pushCell();
    else if (char === "\n" || char === "\r") {
      pushRow();
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      line += 1;
      rowLine = line;
    } else if (char === '"' && cell === "" && !closedQuote) quoted = true;
    else {
      if (char === '"' || closedQuote) throw new CsvIssueError({ code: "quote", line });
      cell += char;
    }
    if (cell.length > maxCellLength) throw new CsvIssueError({ code: "cellLength", line: rowLine, maximum: maxCellLength });
  }
  if (quoted) throw new CsvIssueError({ code: "unclosed", line: rowLine });
  if (cell !== "" || cells.length > 0 || closedQuote) pushRow();
  const header = rows.shift();
  if (!header) throw new CsvIssueError({ code: "empty" });
  const headers = header.cells.map(value => value.trim());
  if (headers.some(value => !value) || new Set(headers).size !== headers.length) throw new CsvIssueError({ code: "headers" });
  return { headers, rows };
}

export interface PrepareCsvOptions {
  fields: readonly CsvImportField[];
  /** Field ID → source header. Unmapped optional fields receive an empty string. */
  mapping: Readonly<Record<string, string>>;
  duplicatePolicy?: CsvDuplicatePolicy;
  duplicateKey?: (record: Readonly<Record<string, string>>) => string;
  existingKeys?: readonly string[];
  validateRow?: (record: Readonly<Record<string, string>>) => readonly string[];
}

export function prepareCsvRowsDetailed(csv: ParsedCsv, options: PrepareCsvOptions): readonly CsvDetailedImportRow[] {
  const { fields, mapping, duplicateKey, validateRow, duplicatePolicy = "skip" } = options;
  if (!fields.length || new Set(fields.map(field => field.id)).size !== fields.length || fields.some(field => !field.id)) throw new CsvIssueError({ code: "fields" });
  const mapped = fields.flatMap(field => mapping[field.id] ? [mapping[field.id]] : []);
  if (new Set(mapped).size !== mapped.length) throw new CsvIssueError({ code: "mappingDuplicate" });
  for (const field of fields) {
    if (field.required && !mapping[field.id]) throw new CsvIssueError({ code: "mappingRequired", field: field.label });
    if (mapping[field.id] && !csv.headers.includes(mapping[field.id] ?? "")) throw new CsvIssueError({ code: "mappingMissing", field: field.label });
  }
  const seen = new Set(options.existingKeys ?? []);
  return csv.rows.map((row, index) => {
    const record = Object.fromEntries(fields.map(field => [field.id, row.cells[csv.headers.indexOf(mapping[field.id] ?? "")] ?? ""]));
    const issues: CsvIssue[] = [];
    if (row.cells.length !== csv.headers.length) issues.push({ code: "columnCount", expected: csv.headers.length, found: row.cells.length });
    for (const field of fields) {
      const value = record[field.id] ?? "";
      if (field.required && !value.trim()) issues.push({ code: "required", field: field.label });
      const issue = field.validate?.(value, record);
      if (issue) issues.push({ code: "fieldValidation", field: field.label, message: issue });
    }
    issues.push(...(validateRow?.(record) ?? []).map(message => ({ code: "host" as const, message })));
    let status: CsvRowStatus = issues.length ? "invalid" : "ready";
    if (status === "ready" && duplicateKey) {
      const key = duplicateKey(record);
      if (key && seen.has(key) && duplicatePolicy !== "allow") {
        status = duplicatePolicy === "skip" ? "duplicate" : "invalid";
        issues.push({ code: "duplicate", skipped: duplicatePolicy === "skip" });
      }
      if (key) seen.add(key);
    }
    return { id: `row-${index + 1}`, line: row.line, record, source: row.cells, status, messages: issues.map(csvIssueMessage), issues };
  });
}

/** The original helper retains its exact row object shape and English diagnostics. */
export function prepareCsvRows(csv: ParsedCsv, options: PrepareCsvOptions): readonly CsvImportRow[] {
  return prepareCsvRowsDetailed(csv, options).map(({ id, line, record, source, status, messages }) => ({ id, line, record, source, status, messages }));
}

/** Completed and rejected validation rows never enter a retry batch. */
export function pendingCsvRows<Row extends CsvImportRow>(rows: readonly Row[]): readonly Row[] {
  return rows.filter(row => row.status === "ready" || row.status === "error" || row.status === "cancelled");
}

/** Quote every cell and neutralize spreadsheet formulas, including whitespace-prefixed formulas. */
export function csvReportCell(value: string | number): string {
  const raw = String(value);
  let offset = 0;
  while (offset < raw.length && (raw.charCodeAt(offset) <= 32 || /\s/u.test(raw[offset] ?? ""))) offset += 1;
  const safe = /^[=+@-]/.test(raw.slice(offset)) || /^[\t\r\n]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export interface CsvReportLabels { sourceLine: string; extraSourceCells: string; status: string; errors: string; statusLabel: (status: CsvRowStatus) => string }
export function csvErrorReport(headers: readonly string[], rows: readonly CsvImportRow[], labels: Partial<CsvReportLabels> = {}): string {
  const report = [[labels.sourceLine ?? "Source line", ...headers, labels.extraSourceCells ?? "Extra source cells", labels.status ?? "Status", labels.errors ?? "Errors"].map(csvReportCell).join(",")];
  for (const row of rows.filter(row => ["invalid", "duplicate", "error", "cancelled", "skipped"].includes(row.status))) {
    report.push([row.line, ...headers.map((_, index) => row.source[index] ?? ""), row.source.length > headers.length ? JSON.stringify(row.source.slice(headers.length)) : "", labels.statusLabel?.(row.status) ?? row.status, row.messages.join("; ")].map(csvReportCell).join(","));
  }
  return `\uFEFF${report.join("\r\n")}\r\n`;
}
