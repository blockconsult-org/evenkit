import { arc, pie, type PieArcDatum } from "d3-shape";

export interface DonutSegment { value: number; fraction: number; path: string }

/** Scale first so a valid set of finite values cannot overflow its total. */
export function donutSegments(values: readonly number[]): DonutSegment[] {
  if (values.some(value => !Number.isFinite(value) || value < 0)) return [];
  const max = values.reduce((maximum, value) => Math.max(maximum, value), 0);
  if (!max) return values.map(() => ({ value: 0, fraction: 0, path: "" }));
  const scaled = values.map(value => value / max);
  const total = scaled.reduce((sum, value) => sum + value, 0);
  const shape = arc<PieArcDatum<number>>().innerRadius(66).outerRadius(100);
  return pie<number>().sort(null).value(value => value)(scaled).map((slice, index) => ({
    value: values[index] ?? 0, fraction: slice.data / total, path: slice.data > 0 ? shape(slice) ?? "" : "",
  }));
}

export function finiteDomain(values: readonly (number | null | undefined)[]): readonly [number, number] {
  const finite = values.filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  if (!finite.length) return [0, 1];
  const min = finite.reduce((minimum, value) => Math.min(minimum, value), Infinity);
  const max = finite.reduce((maximum, value) => Math.max(maximum, value), -Infinity);
  if (min !== max) return [min, max];
  const padding = Math.max(Math.abs(min) * 0.05, 1);
  return [min - padding, max + padding];
}

/** Nearest-category pointer regions align with the endpoint-spaced line points. */
export function sparklineHitBand(index: number, count: number): readonly [number, number] {
  const position = (item: number) => count <= 1 ? 320 : 8 + item / (count - 1) * 624;
  const left = index === 0 ? 0 : (position(index - 1) + position(index)) / 2;
  const right = index === count - 1 ? 640 : (position(index) + position(index + 1)) / 2;
  return [left, right - left];
}

export interface HeatmapAxis { id: string; label: string }
export interface HeatmapCell { rowId: string; columnId: string; value: number | null }
export function validHeatmap(rows: readonly HeatmapAxis[], columns: readonly HeatmapAxis[], cells: readonly HeatmapCell[]): boolean {
  const rowIds = new Set(rows.map(row => row.id)), columnIds = new Set(columns.map(column => column.id));
  const keys = new Set(cells.map(cell => JSON.stringify([cell.rowId, cell.columnId])));
  return rows.length * columns.length <= 2500 && rowIds.size === rows.length && columnIds.size === columns.length
    && rows.every(row => row.id.length > 0) && columns.every(column => column.id.length > 0)
    && keys.size === cells.length && cells.every(cell => rowIds.has(cell.rowId) && columnIds.has(cell.columnId));
}
