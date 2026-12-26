import { describe, expect, it } from "vitest";
import { CsvIssueError, prepareCsvRowsDetailed, csvErrorReport, csvReportCell, parseCsv, pendingCsvRows, prepareCsvRows, type CsvImportField } from "./csv-import-model.js";

const fields: readonly CsvImportField[] = [{ id: "name", label: "Name", required: true }, { id: "email", label: "Email", required: true }];
const mapping = { name: "Name", email: "Email" };

describe("CSV input boundaries", () => {
  it("preserves quoted commas, multiline text, escaped quotes and source lines", () => {
    const csv = parseCsv('\uFEFFName,Note\r\n"Chen, Mira","first\r\nsecond ""quoted"""\r\nJon,plain\r\n');
    expect(csv.headers).toEqual(["Name", "Note"]);
    expect(csv.rows).toEqual([
      { line: 2, cells: ["Chen, Mira", 'first\r\nsecond "quoted"'] },
      { line: 4, cells: ["Jon", "plain"] },
    ]);
  });
  it("rejects ambiguous headers, malformed quotes and oversized inputs", () => {
    expect(() => parseCsv('Name,Name\nA,B')).toThrow("unique");
    expect(() => parseCsv('Name\n"unfinished')).toThrow("Unclosed");
    expect(() => parseCsv('Name\n"closed"x')).toThrow("Unexpected");
    expect(() => parseCsv("Name\na\nb", { maxRows: 1 })).toThrow("row limit");
    expect(() => parseCsv("Name\né", { maxBytes: 6 })).toThrow("byte limit");
    expect(() => parseCsv("Name,Email", { maxColumns: 1 })).toThrow("column limit");
  });
});

describe("import row validation and replay", () => {
  it("validates shape and required values, and does not let invalid rows claim duplicate keys", () => {
    const rows = prepareCsvRows(parseCsv("Name,Email\n,a@example.com\nAda,a@example.com\nAda,a@example.com\nExtra,e@example.com,unexpected"), { fields, mapping, duplicateKey: row => row.email ?? "" });
    expect(rows.map(row => row.status)).toEqual(["invalid", "ready", "duplicate", "invalid"]);
    expect(rows[3]?.messages).toContain("Expected 2 columns; found 3.");
    expect(() => prepareCsvRows(parseCsv("Name,Email\nAda,a@example.com"), { fields, mapping: { name: "Name", email: "Name" } })).toThrow("at most one");
  });
  it("applies existing-key duplicate policy and excludes committed rows from retry", () => {
    const csv = parseCsv("Name,Email\nAda,a@example.com\nBen,b@example.com\nCam,c@example.com");
    const options = { fields, mapping, duplicateKey: (row: Readonly<Record<string, string>>) => row.email ?? "", existingKeys: ["a@example.com"] };
    expect(prepareCsvRows(csv, { ...options, duplicatePolicy: "error" })[0]?.status).toBe("invalid");
    const rows = prepareCsvRows(csv, { ...options, duplicatePolicy: "allow" });
    const attempted = rows.map((row, index) => ({ ...row, status: index === 0 ? "success" as const : index === 1 ? "error" as const : "cancelled" as const }));
    expect(pendingCsvRows(attempted).map(row => row.id)).toEqual(["row-2", "row-3"]);
  });
  it("quotes report cells and neutralizes formulas in data, headers and messages", () => {
    expect(csvReportCell('  =SUM(1,2)')).toBe('"\'  =SUM(1,2)"');
    expect(csvReportCell('a,"b"')).toBe('"a,""b"""');
    const rows = prepareCsvRows(parseCsv('Name,Email\n"=1+1",'), { fields, mapping });
    const report = csvErrorReport(["Name", "=Email"], rows);
    expect(report).toContain('"\'=Email"');
    expect(report).toContain('"\'=1+1"');
    expect(report).toContain('"Email is required."');
  });
  it("provides structured issues without adding metadata to legacy row objects", () => {
    const csv = parseCsv("Name,Email\nAda,");
    const options = { fields, mapping };
    const detailed = prepareCsvRowsDetailed(csv, options);
    expect(detailed[0]?.issues).toEqual([{ code: "required", field: "Email" }]);
    expect(prepareCsvRows(csv, options)[0]).not.toHaveProperty("issues");
    expect(prepareCsvRows(csv, options)[0]?.messages).toEqual(["Email is required."]);
    try { parseCsv("Name\n\"unfinished"); }
    catch (error) {
      expect(error).toBeInstanceOf(CsvIssueError);
      expect((error as CsvIssueError).issue).toEqual({ code: "unclosed", line: 2 });
      return;
    }
    throw new Error("Expected the unclosed quoted field to be rejected.");
  });
  it("localizes optional report labels while preserving formula protection", () => {
    const rows = prepareCsvRows(parseCsv('Name,Email\n"=1+1",'), { fields, mapping });
    const report = csvErrorReport(["Name", "Email"], rows, { sourceLine: "Quellzeile", errors: "Fehler", statusLabel: () => "Ungültig" });
    expect(report).toContain('"Quellzeile"');
    expect(report).toContain('"Ungültig"');
    expect(report).toContain("'=" + "1+1");
  });

});
