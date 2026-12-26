import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { DonutChart } from "./chart-extensions.js";
import { donutSegments, finiteDomain, sparklineHitBand, validHeatmap } from "./chart-extensions-model.js";

describe("extended chart data integrity", () => {
  it("keeps zero totals and invalid slices out of percentage geometry", () => {
    expect(donutSegments([0, 0]).every(segment => segment.fraction === 0 && segment.path === "")).toBe(true);
    expect(donutSegments([-1, 2])).toEqual([]);
    expect(donutSegments([Infinity])).toEqual([]);
    const slices = donutSegments([Number.MAX_VALUE, Number.MAX_VALUE]);
    expect(slices.map(slice => slice.fraction)).toEqual([0.5, 0.5]);
    expect(slices.every(slice => !/NaN|Infinity/.test(slice.path))).toBe(true);
    const markup = renderToStaticMarkup(createElement(DonutChart, { title: "Zero total", unit: "items", summary: "No items.", data: [{ id: "zero", label: "Zero", values: { n: 0 } }], series: { id: "n", label: "Items" } }));
    expect(markup).toContain(">0%</text>");
    expect(markup).not.toContain(">100%</text>");
    const measured = renderToStaticMarkup(createElement(DonutChart, { title: "Measured total", unit: "items", summary: "Two categories.", data: [{ id: "a", label: "A", values: { n: 20 } }, { id: "b", label: "B", values: { n: 30 } }], series: { id: "n", label: "Items" } }));
    expect(measured).toContain(">50</text>");
    expect(measured).not.toContain(">100%</text>");
  });
  it("makes pointer bands meet at the midpoints between line markers", () => {
    expect(sparklineHitBand(0, 1)).toEqual([0, 640]);
    expect(sparklineHitBand(0, 3)).toEqual([0, 164]);
    expect(sparklineHitBand(1, 3)).toEqual([164, 312]);
    expect(sparklineHitBand(2, 3)).toEqual([476, 164]);
    expect(finiteDomain([null, NaN, 5, 5])).toEqual([4, 6]);
  });
  it("rejects ambiguous or unbounded heatmap coordinates", () => {
    const rows = [{ id: "r", label: "Row" }], columns = [{ id: "c", label: "Column" }];
    expect(validHeatmap(rows, columns, [{ rowId: "r", columnId: "c", value: 0 }])).toBe(true);
    expect(validHeatmap(rows, columns, [{ rowId: "r", columnId: "missing", value: 3 }])).toBe(false);
    expect(validHeatmap(rows, columns, [{ rowId: "r", columnId: "c", value: 1 }, { rowId: "r", columnId: "c", value: 2 }])).toBe(false);
    expect(validHeatmap([...rows, ...rows], columns, [])).toBe(false);
  });
});
