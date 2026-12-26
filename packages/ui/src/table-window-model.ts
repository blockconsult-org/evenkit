export interface TableWindowItem { id: string; expanded: boolean }
export function tableWindowOffsets(items: readonly TableWindowItem[], measurements: ReadonlyMap<string, number>, estimate: number): number[] {
  const offsets = [0];
  for (const item of items) {
    const measured = measurements.get(JSON.stringify([item.id, item.expanded]));
    offsets.push(offsets[offsets.length - 1]! + (measured ?? estimate * (item.expanded ? 4 : 1)));
  }
  return offsets;
}
export function tableWindowIndex(offsets: readonly number[], position: number): number {
  let low = 0; let high = offsets.length - 1;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (offsets[mid]! <= position) low = mid; else high = mid - 1;
  }
  return Math.min(low, Math.max(0, offsets.length - 2));
}
export function tableWindowIndices(offsets: readonly number[], top: number, height: number, overscan: number, pinned: readonly number[]): number[] {
  const count = offsets.length - 1;
  if (count < 1) return [];
  const start = Math.max(0, tableWindowIndex(offsets, top) - overscan);
  const end = Math.min(count - 1, tableWindowIndex(offsets, top + height) + overscan);
  const indices = new Set(pinned.filter(index => index >= 0 && index < count));
  for (let index = start; index <= end; index++) indices.add(index);
  return [...indices].sort((a, b) => a - b);
}
