import { describe, expect, it } from "vitest";
import { tableWindowIndex, tableWindowIndices, tableWindowOffsets } from "./table-window-model.js";

describe("variable table windows", () => {
  it("uses separate expanded and collapsed measurements and recomputes positions after reorder", () => {
    const measurements = new Map([[JSON.stringify(["one", false]), 50], [JSON.stringify(["one", true]), 260], [JSON.stringify(["two", false]), 60]]);
    expect(tableWindowOffsets([{ id: "one", expanded: false }, { id: "two", expanded: false }], measurements, 44)).toEqual([0, 50, 110]);
    expect(tableWindowOffsets([{ id: "one", expanded: true }, { id: "two", expanded: false }], measurements, 44)).toEqual([0, 260, 320]);
    expect(tableWindowOffsets([{ id: "two", expanded: false }, { id: "one", expanded: true }], measurements, 44)).toEqual([0, 60, 320]);
  });
  it("retains focused and editing rows in document order without rendering the whole skipped range", () => {
    const offsets = tableWindowOffsets(Array.from({ length: 1000 }, (_, index) => ({ id: String(index), expanded: false })), new Map(), 50);
    const window = tableWindowIndices(offsets, 25000, 200, 1, [0, 999, -1, 1000, 999]);
    expect(window).toEqual([0, 499, 500, 501, 502, 503, 504, 505, 999]);
    expect(tableWindowIndices(offsets, 999999, 200, 1, [])).toEqual([998, 999]);
    expect(tableWindowIndex(offsets, 25000)).toBe(500);
    expect(tableWindowIndices([0], 0, 400, 3, [0])).toEqual([]);
  });
});
