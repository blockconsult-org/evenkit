"use client";

import { useId, useRef, type ReactNode } from "react";
import { classes } from "./classes.js";
import { Label } from "./field.js";
import { IconButton } from "./icon-button.js";
import { Columns3Icon, XIcon } from "./icons.js";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "./overlays.js";
import { Checkbox } from "./selection-controls.js";
import { Select } from "./select.js";
import { formatNumber } from "./formatting-utils.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection, type KitDirection } from "./localization.js";

export interface SortControlLabels { label: string; defaultOrder: string; field: (label: string) => string; direction: (label: string) => string; ascending: string; descending: string; clear: (label: string) => string }
export interface BulkActionBarLabels { selectedRecords: string; selected: (count: number, locale: string) => string; bulkActions: string; clear: string }
export interface ColumnSettingsLabels { label: string; title: string; description: string; columns: string; density: string; defaultDensity: string; compactDensity: string }
declare module "./localization.js" { interface KitMessageCatalog { sortControl: SortControlLabels; bulkActionBar: BulkActionBarLabels; columnSettings: ColumnSettingsLabels } }
const defaultSortLabels: SortControlLabels = { label: "Sort records", defaultOrder: "Default order", field: label => `${label}: field`, direction: label => `${label}: direction`, ascending: "Ascending", descending: "Descending", clear: label => `Clear ${label.toLowerCase()}` };
const defaultBulkLabels: BulkActionBarLabels = { selectedRecords: "Selected records", selected: (count, locale) => `${formatNumber(count, { locale })} selected`, bulkActions: "Bulk actions", clear: "Clear selection" };
const defaultColumnLabels: ColumnSettingsLabels = { label: "Display settings", title: "Display settings", description: "Choose columns and row spacing.", columns: "Visible columns", density: "Row spacing", defaultDensity: "Default", compactDensity: "Compact" };

export interface TableSort { id: string; direction: "asc" | "desc" }
export interface SortControlProps {
  fields: readonly { id: string; label: string; disabled?: boolean }[];
  value: TableSort | null;
  onValueChange: (sort: TableSort | null) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
  labels?: Partial<SortControlLabels>;
  dir?: KitDirection;
}

/** Field and direction are one controlled value, suitable for lists as well as tables. */
export function SortControl({ fields, value, onValueChange, label: suppliedLabel, disabled = false, className, labels: overrides, dir: suppliedDir }: SortControlProps) {
  const labels = useComponentLabels("sortControl", defaultSortLabels, overrides);
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const label = suppliedLabel ?? labels.label;
  const id = useId();
  const fieldRef = useRef<HTMLButtonElement>(null);
  return <LocaleDirectionProvider dir={dir}><div dir={dir} className={classes("pk-sort-control", className)} role="group" aria-labelledby={`${id}-label`}>
    <Label id={`${id}-label`} htmlFor={`${id}-field`}>{label}</Label>
    <div className="pk-sort-control-fields">
      <Select ref={fieldRef} id={`${id}-field`} aria-label={labels.field(label)} controlSize="sm" disabled={disabled} value={value?.id ?? ""} placeholder={labels.defaultOrder}
        options={fields.map(field => ({ value: field.id, label: field.label, ...(field.disabled !== undefined ? { disabled: field.disabled } : {}) }))}
        onValueChange={field => onValueChange({ id: field, direction: value?.direction ?? "asc" })} />
      <div className="pk-sort-control-order">
        <Select aria-label={labels.direction(label)} controlSize="sm" disabled={disabled || value === null} value={value?.direction ?? "asc"}
          options={[{ value: "asc", label: labels.ascending }, { value: "desc", label: labels.descending }]}
          onValueChange={direction => { if (value && (direction === "asc" || direction === "desc")) onValueChange({ ...value, direction }); }} />
        {value ? <IconButton size="sm" label={labels.clear(label)} disabled={disabled} onClick={() => { fieldRef.current?.focus(); onValueChange(null); }}><XIcon size="sm" /></IconButton> : null}
      </div>
    </div>
  </div></LocaleDirectionProvider>;
}

export interface BulkActionBarProps {
  count: number;
  /** Describe exactly which records the selected IDs can include. */
  scopeLabel: string;
  children?: ReactNode;
  onClear: () => void;
  disabled?: boolean;
  className?: string;
  labels?: Partial<BulkActionBarLabels>;
  dir?: KitDirection;
}

export function BulkActionBar({ count, scopeLabel, children, onClear, disabled = false, className, labels: overrides, dir: suppliedDir }: BulkActionBarProps) {
  const labels = useComponentLabels("bulkActionBar", defaultBulkLabels, overrides);
  const { locale } = useLocale();
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  if (count <= 0) return null;
  return <LocaleDirectionProvider dir={dir}><div dir={dir} className={classes("pk-bulk-action-bar", className)} role="group" aria-label={labels.selectedRecords} aria-busy={disabled || undefined}>
    <p><strong>{labels.selected(count, locale)}</strong><span>{scopeLabel}</span></p>
    <fieldset className="pk-bulk-action-controls" aria-label={labels.bulkActions} disabled={disabled}>{children}<IconButton size="sm" label={labels.clear} onClick={onClear}><XIcon size="sm" /></IconButton></fieldset>
  </div></LocaleDirectionProvider>;
}

export interface ColumnSetting { id: string; label: string; required?: boolean }
export interface ColumnSettingsProps {
  columns: readonly ColumnSetting[];
  hiddenIds: readonly string[];
  onHiddenIdsChange: (ids: readonly string[]) => void;
  density: "default" | "compact";
  onDensityChange: (density: "default" | "compact") => void;
  disabled?: boolean;
  label?: string;
  labels?: Partial<ColumnSettingsLabels>;
  dir?: KitDirection;
}

/** The host persists these values. Required columns and the final visible column cannot be hidden. */
export function ColumnSettings({ columns, hiddenIds, onHiddenIdsChange, density, onDensityChange, disabled = false, label, labels: overrides, dir: suppliedDir }: ColumnSettingsProps) {
  const labels = useComponentLabels("columnSettings", defaultColumnLabels, overrides);
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const densityId = useId();
  const requestedVisible = columns.filter(column => column.required || !hiddenIds.includes(column.id));
  const visible = requestedVisible.length > 0 ? requestedVisible : columns.slice(0, 1);
  return <LocaleDirectionProvider dir={dir}><Popover><PopoverTrigger asChild><IconButton dir={dir} size="sm" variant="outline" disabled={disabled} label={label ?? labels.label}><Columns3Icon size="sm" /></IconButton></PopoverTrigger>
    <PopoverContent dir={dir} className="pk-column-settings" align="end"><PopoverTitle>{labels.title}</PopoverTitle><PopoverDescription>{labels.description}</PopoverDescription>
      <fieldset className="pk-column-settings-list" disabled={disabled}><legend>{labels.columns}</legend>{columns.map(column => {
        const checked = visible.some(item => item.id === column.id);
        return <Checkbox key={column.id} label={column.label} checked={checked} disabled={column.required || (checked && visible.length === 1)}
          onCheckedChange={next => onHiddenIdsChange(next === true ? hiddenIds.filter(id => id !== column.id) : [...new Set([...hiddenIds, column.id])])} />;
      })}</fieldset>
      <div className="pk-column-settings-density"><Label htmlFor={densityId}>{labels.density}</Label><Select id={densityId} aria-label={labels.density} controlSize="sm" value={density} disabled={disabled}
        options={[{ value: "default", label: labels.defaultDensity }, { value: "compact", label: labels.compactDensity }]} onValueChange={next => { if (next === "default" || next === "compact") onDensityChange(next); }} /></div>
    </PopoverContent>
  </Popover></LocaleDirectionProvider>;
}
