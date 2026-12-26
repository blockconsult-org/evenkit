import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CsvImport } from "./csv-import.js";
import { Scheduler } from "./scheduler.js";
import { ImageEditor } from "./image-editor.js";
import { KanbanBoard } from "./kanban.js";
import { applyKanbanMove, KanbanIssueError, type KanbanColumn } from "./kanban-model.js";
import { ReorderableList } from "./reorderable-list.js";
import { LocaleProvider } from "./localization.js";

const columns: readonly KanbanColumn[] = [{ id: "one", title: "Host column", items: [{ id: "task", title: "Host task" }] }];

describe("workflow localization", () => {
  it("keeps typed board issues and the legacy diagnostic text", () => {
    try { applyKanbanMove(columns, { kind: "item", itemId: "task", columnId: "missing", index: 0 }); }
    catch (error) {
      expect(error).toBeInstanceOf(KanbanIssueError);
      expect((error as KanbanIssueError).code).toBe("missingColumn");
      expect((error as Error).message).toBe("The destination column is no longer available.");
      return;
    }
    throw new Error("Expected the invalid destination to be rejected.");
  });

  it("translates board and list chrome while retaining host content and overrides", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: {
      kanban: { filter: "Karten suchen", moveItem: title => `${title} verschieben`, summary: (items, count) => `${items} Karten in ${count} Spalten` },
      reorderableList: { column: "Einträge" },
    } }, createElement(KanbanBoard, { title: "Host board", defaultColumns: columns, onSave: async () => undefined, labels: { filterPlaceholder: "Host placeholder" } }),
    createElement(ReorderableList, { title: "Host list", defaultItems: columns[0]!.items, onSave: async () => undefined })));
    expect(html).toContain("Host board");
    expect(html).toContain("Host column");
    expect(html).toContain("1 Karten in 1 Spalten");
    expect(html).toContain('aria-label="Host task verschieben"');
    expect(html).toContain('placeholder="Host placeholder"');
    expect(html).toContain('aria-label="Einträge"');
    const override = renderToStaticMarkup(createElement(LocaleProvider, { messages: { reorderableList: { column: "Einträge" } } },
      createElement(ReorderableList, { title: "Host list", defaultItems: [], onSave: async () => undefined, labels: { listColumn: "Local list column" } })));
    expect(override).toContain('aria-label="Local list column"');
    expect(html).toContain('dir="rtl"');
    const english = renderToStaticMarkup(createElement(KanbanBoard, { title: "Host board", defaultColumns: columns, onSave: async () => undefined }));
    expect(english).toContain("Filter cards");
    expect(english).not.toContain('dir="ltr"');
  });

  it("localizes image editor chrome and keeps explicit labels above provider messages", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: {
      imageEditor: { title: () => "Bild bearbeiten", choose: "Bild wählen", save: "Bild speichern", maximumDimensions: (width, height) => `Bis ${width} × ${height} Pixel` },
    } }, createElement(ImageEditor, { onExport: () => undefined, labels: { save: "Host save" } })));
    expect(html).toContain("Bild bearbeiten");
    expect(html).toContain('aria-label="Bild wählen"');
    expect(html).toContain("Bis 1024 × 1024 Pixel");
    expect(html).toContain("Host save");
    expect(html).toContain('dir="rtl"');
    const english = renderToStaticMarkup(createElement(ImageEditor, { onExport: () => undefined }));
    expect(english).toContain("Edit image");
    expect(english).not.toContain('dir="ltr"');
  });

  it("keeps the scheduler legacy locale outside a scope and uses provider formatting inside it", () => {
    const props = { events: [], today: "2026-11-19", initialDate: "2026-11-19", initialView: "day" as const };
    const english = renderToStaticMarkup(createElement(Scheduler, props));
    expect(english).toContain("Thursday 19 November");
    const translated = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: {
      scheduler: { schedule: "Zeitplan", emptyDay: "Keine Termine", date: "Kalenderdatum" },
    } }, createElement(Scheduler, props)));
    expect(translated).toContain("Donnerstag, 19. November");
    expect(translated).toContain("Keine Termine");
    expect(translated).toContain("Kalenderdatum");
    expect(translated).toContain('dir="rtl"');
    const calendarOverride = renderToStaticMarkup(createElement(LocaleProvider, { locale: "en-US-u-ca-islamic" }, createElement(Scheduler, props)));
    expect(calendarOverride).toContain("Thursday, November 19");
    expect(calendarOverride).not.toContain("Jumada");
  });

  it("scopes CSV interface text while preserving host schema names", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl", messages: {
      csvImport: { choose: "CSV-Datei wählen", file: "CSV-Datei", upload: "Hochladen", fileHelp: () => "UTF-8 mit Kopfzeile" },
    } }, createElement(CsvImport, { title: "Host import", fields: [{ id: "name", label: "Host name", required: true }], onImportRow: async () => ({ status: "success" as const }), labels: { choose: "Local file choice" } })));
    expect(html).toContain("Host import");
    expect(html).toContain("Local file choice");
    expect(html).toContain("CSV-Datei");
    expect(html).toContain("UTF-8 mit Kopfzeile");
    expect(html).toContain('dir="rtl"');
  });

});
