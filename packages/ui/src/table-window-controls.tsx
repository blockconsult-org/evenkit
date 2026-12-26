"use client";

import { useId, useState, type RefObject } from "react";
import { Button } from "./button.js";
import { TextField } from "./field.js";
import { formatNumber } from "./formatting-utils.js";
import { useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";
import type { TableRowsHandle } from "./data-table-rows.js";
import type { DataTableVirtualization, TableWindowLabels } from "./table-expansion.js";

const defaultLabels: TableWindowLabels = {
  goTo: "Go to row on this page", jump: "Go to row", showAll: "Show all rows on this page", showWindow: "Render visible rows",
  help: "Show all rows to search this page with your browser’s Find command.",
};

export function TableWindowControls({ count, handle, all, onAllChange, disabled, labels: overrides, helpId }: {
  count: number;
  handle: RefObject<TableRowsHandle | null>;
  all: boolean;
  onAllChange: (all: boolean) => void;
  disabled: boolean;
  labels: DataTableVirtualization["labels"];
  helpId: string;
}) {
  const labels = useComponentLabels("tableWindow", defaultLabels, overrides);
  const dir = useLocaleDirection();
  const { locale } = useLocale();
  const [target, setTarget] = useState("1");
  const id = useId();
  const index = Number(target) - 1;
  const valid = Number.isSafeInteger(index) && index >= 0 && index < count;
  function jump() { if (valid && !disabled) handle.current?.goTo(index); }
  return <div className="pk-table-window-controls" dir={dir}>
    <div className="pk-table-window-actions">
      <TextField label={labels.goTo} form={`${id}-row-navigation`} type="number" min={1} max={Math.max(1, count)} step={1} value={target} disabled={disabled || count === 0}
        error={count > 0 && !valid ? <bdi dir="ltr">{formatNumber(1, { locale })}–{formatNumber(count, { locale })}</bdi> : undefined}
        onChange={event => setTarget(event.target.value)} onKeyDown={event => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.key === "Enter") { event.preventDefault(); jump(); }
        }} />
      <Button variant="outline" disabled={disabled || !valid} onClick={jump}>{labels.jump}</Button>
      <Button variant="ghost" aria-pressed={all} onClick={() => onAllChange(!all)}>{all ? labels.showWindow : labels.showAll}</Button>
    </div>
    <p id={helpId}>{labels.help}</p>
  </div>;
}
