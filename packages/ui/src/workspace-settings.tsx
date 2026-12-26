"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type KeyboardEvent } from "react";
import { themes, themeNames, type ThemeName } from "@evenkit/tokens";
import { Button } from "./button.js";
import { classes } from "./classes.js";
import { ActionMessage, Spinner } from "./feedback.js";
import { SearchField } from "./form-controls.js";
import { Avatar } from "./foundations.js";
import { CheckIcon, ChevronsUpDownIcon } from "./icons.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "./overlays.js";
import { RadioGroup } from "./selection-controls.js";
import { SelectField } from "./select.js";

export const defaultWorkspaceSwitcherLabels = {
  switchWorkspace: "Switch workspace", noWorkspace: "No workspace", workspace: "Workspace", chooseWorkspace: "Choose workspace",
  description: "Choose where you want to work.", search: "Find a workspace", list: "Workspaces", empty: "No matching workspaces.",
  opening: "Opening workspace…", cancel: "Cancel switch", retry: "Retry switch", failedHeading: "Workspace did not change",
  cancelled: "Workspace change cancelled.", unavailable: "This workspace is no longer available.", failed: "The workspace could not be opened.",
  switched: (name: string) => `Switched to ${name}.`, triggerLabel: (label: string, name: string) => `${label}: ${name}`,
};
export type WorkspaceSwitcherLabels = typeof defaultWorkspaceSwitcherLabels;
export const defaultSettingsLayoutLabels = { navigation: "Settings sections" };
export type SettingsLayoutLabels = typeof defaultSettingsLayoutLabels;
export const defaultAppearancePreferencesLabels = {
  colorMode: "Color mode", system: "System", systemDescription: "Follow your device setting.", light: "Light", dark: "Dark",
  colorTheme: "Color theme", density: "Density", defaultDensity: "Default", compact: "Compact", locale: "Locale",
  themeName: (_theme: ThemeName, name: string) => name,
};
export type AppearancePreferencesLabels = typeof defaultAppearancePreferencesLabels;
declare module "./localization.js" {
  interface KitMessageCatalog {
    workspaceSwitcher: WorkspaceSwitcherLabels;
    settingsLayout: SettingsLayoutLabels;
    appearancePreferences: AppearancePreferencesLabels;
  }
}

export interface WorkspaceOption { id: string; name: string; description?: string; unavailable?: string }
export interface WorkspaceSwitcherProps {
  workspaces: readonly WorkspaceOption[];
  value: string;
  onValueChange: (id: string) => void;
  /** Prepare the change; commit it in onValueChange after this promise succeeds. */
  onSwitch?: (id: string, context: { signal: AbortSignal }) => Promise<void>;
  disabled?: boolean;
  label?: string;
  labels?: Partial<WorkspaceSwitcherLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

export function WorkspaceSwitcher({ workspaces, value, onValueChange, onSwitch, disabled = false, label: suppliedLabel, labels: overrides, dir }: WorkspaceSwitcherProps) {
  const labels = useComponentLabels("workspaceSwitcher", defaultWorkspaceSwitcherLabels, overrides);
  const direction = useLocaleDirection();
  const { locale } = useLocale();
  const label = suppliedLabel ?? labels.switchWorkspace;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ id: string; message?: string; builtin?: "unavailable" | "failed" } | null>(null);
  const [note, setNote] = useState<{ kind: "cancelled" } | { kind: "switched"; name: string } | null>(null);
  const request = useRef<AbortController | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restoreSearch = useRef(false);
  const latestOptions = useRef(workspaces);
  latestOptions.current = workspaces;
  const current = workspaces.find(workspace => workspace.id === value);
  const canRetry = failure && workspaces.some(workspace => workspace.id === failure.id && !workspace.unavailable);
  const filtered = workspaces.filter(workspace => `${workspace.name} ${workspace.description ?? ""}`.toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)));
  useEffect(() => () => request.current?.abort(), []);
  useLayoutEffect(() => { request.current?.abort(); request.current = null; setPending(null); setFailure(null); if (disabled) setOpen(false); }, [value, disabled]);
  useLayoutEffect(() => { if (pending) cancelButton.current?.focus(); else if (restoreSearch.current) { restoreSearch.current = false; search.current?.focus(); } }, [pending]);
  function cancel() { request.current?.abort(); request.current = null; restoreSearch.current = true; setPending(null); setNote({ kind: "cancelled" }); }
  function changeOpen(next: boolean) {
    if (!next) { request.current?.abort(); request.current = null; setPending(null); }
    setOpen(next);
    if (next) { setQuery(""); setFailure(null); setNote(null); }
  }
  async function choose(id: string) {
    const next = workspaces.find(workspace => workspace.id === id);
    if (!next || next.unavailable || disabled || pending) return;
    if (id === value) { changeOpen(false); return; }
    const controller = new AbortController();
    request.current?.abort(); request.current = controller;
    setPending(id); setFailure(null); setNote(null);
    try {
      await onSwitch?.(id, { signal: controller.signal });
      if (controller.signal.aborted || request.current !== controller) return;
      const available = latestOptions.current.find(workspace => workspace.id === id);
      if (!available || available.unavailable) {
        request.current = null; restoreSearch.current = true; setPending(null); setFailure({ id, builtin: "unavailable" }); return;
      }
      request.current = null; setPending(null); setOpen(false); setNote({ kind: "switched", name: next.name });
      onValueChange(id);
    } catch (error: unknown) {
      if (controller.signal.aborted || request.current !== controller) return;
      request.current = null; restoreSearch.current = true; setPending(null);
      setFailure(error instanceof Error && error.message.trim() ? { id, message: error.message } : { id, builtin: "failed" });
    }
  }
  function move(event: KeyboardEvent<HTMLElement>) {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey || !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const options = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
    if (!options.length) return;
    event.preventDefault();
    const index = options.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : event.key === "ArrowDown" ? (index + 1) % options.length : (index - 1 + options.length) % options.length;
    options[next]?.focus();
  }
  return <LocaleDirectionProvider dir={dir}><div dir={dir ?? direction} className="pk-workspace-switcher">
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger asChild><Button ref={trigger} className="pk-workspace-trigger" variant="outline" disabled={disabled} aria-label={labels.triggerLabel(label, current?.name ?? labels.noWorkspace)} startIcon={<Avatar name={current?.name ?? labels.workspace} size="sm" decorative />} endIcon={<ChevronsUpDownIcon size="sm" />}>{current?.name ?? labels.chooseWorkspace}</Button></PopoverTrigger>
      <PopoverContent className="pk-workspace-popover" align="start" onOpenAutoFocus={event => { event.preventDefault(); search.current?.focus(); }} onCloseAutoFocus={event => { event.preventDefault(); trigger.current?.focus(); }}>
        <PopoverTitle>{label}</PopoverTitle><PopoverDescription>{labels.description}</PopoverDescription>
        <SearchField ref={search} label={labels.search} value={query} disabled={pending !== null} onValueChange={setQuery} onKeyDown={event => { if (event.key === "ArrowDown") move(event); }} />
        <ul ref={list} className="pk-workspace-list" aria-label={labels.list} onKeyDown={move}>{filtered.map(workspace => <li key={workspace.id}>
          <button className="pk-workspace-option" type="button" disabled={Boolean(workspace.unavailable) || pending !== null} aria-current={workspace.id === value ? "true" : undefined} onClick={() => { void choose(workspace.id); }}>
            <Avatar name={workspace.name} size="sm" decorative /><span className="pk-workspace-option-text"><strong>{workspace.name}</strong>{workspace.description ? <span>{workspace.description}</span> : null}{workspace.unavailable ? <span>{workspace.unavailable}</span> : null}</span>{workspace.id === value ? <CheckIcon size="sm" /> : null}
          </button>
        </li>)}</ul>
        {filtered.length === 0 ? <p role="status" className="pk-settings-note">{labels.empty}</p> : null}
        {pending ? <div className="pk-workspace-pending"><span role="status"><Spinner size="sm" aria-hidden="true" />{labels.opening}</span><Button ref={cancelButton} size="sm" variant="outline" onClick={cancel}>{labels.cancel}</Button></div> : null}
        {failure ? <ActionMessage tone="error" heading={labels.failedHeading} actions={canRetry ? <Button variant="outline" size="sm" onClick={() => { void choose(failure.id); }}>{labels.retry}</Button> : undefined}>{failure.builtin ? labels[failure.builtin] : failure.message}</ActionMessage> : null}
      </PopoverContent>
    </Popover>
    <span className="pk-visually-hidden" role="status">{note?.kind === "cancelled" ? labels.cancelled : note ? labels.switched(note.name) : ""}</span>
  </div></LocaleDirectionProvider>;
}

export interface SettingsItem { id: string; label: string; description?: string; disabled?: boolean }
export interface SettingsLayoutProps extends Omit<ComponentPropsWithoutRef<"div">, "title"> {
  items: readonly SettingsItem[];
  activeId: string;
  onNavigate: (id: string) => void;
  navigationLabel?: string;
  labels?: Partial<SettingsLayoutLabels>;
}
export function SettingsLayout({ items, activeId, onNavigate, navigationLabel, labels: overrides, className, children, dir, ...props }: SettingsLayoutProps) {
  const labels = useComponentLabels("settingsLayout", defaultSettingsLayoutLabels, overrides);
  const direction = useLocaleDirection();
  return <LocaleDirectionProvider dir={dir}><div {...props} dir={dir ?? direction} className={classes("pk-settings-layout", className)}>
    <nav aria-label={navigationLabel ?? labels.navigation}><ul className="pk-settings-navigation">{items.map(item => <li key={item.id}><button type="button" className="pk-settings-navigation-item" disabled={item.disabled} aria-current={item.id === activeId ? "page" : undefined} onClick={() => onNavigate(item.id)}><span>{item.label}</span>{item.description ? <small>{item.description}</small> : null}</button></li>)}</ul></nav>
    <div className="pk-settings-content">{children}</div>
  </div></LocaleDirectionProvider>;
}

export type AppearanceMode = "system" | "light" | "dark";
export interface AppearanceValue { theme: ThemeName; mode: AppearanceMode; density?: "default" | "compact"; locale?: string }
export interface AppearancePreferencesProps {
  value: AppearanceValue;
  onValueChange: (value: AppearanceValue) => void;
  /** Supported formatting locales. Labels and application translations belong to the host. */
  locales?: readonly { value: string; label: string }[];
  disabled?: boolean;
  labels?: Partial<AppearancePreferencesLabels>;
  dir?: "ltr" | "rtl" | "auto";
}
export function AppearancePreferences({ value, onValueChange, locales = [], disabled = false, labels: overrides, dir }: AppearancePreferencesProps) {
  const labels = useComponentLabels("appearancePreferences", defaultAppearancePreferencesLabels, overrides);
  const direction = useLocaleDirection();
  return <LocaleDirectionProvider dir={dir}><div dir={dir ?? direction} className="pk-appearance-preferences">
    <RadioGroup label={labels.colorMode} value={value.mode} disabled={disabled} options={[{ value: "system", label: labels.system, description: labels.systemDescription }, { value: "light", label: labels.light }, { value: "dark", label: labels.dark }]} onValueChange={mode => { if (mode === "light" || mode === "dark" || mode === "system") onValueChange({ ...value, mode }); }} />
    <SelectField label={labels.colorTheme} value={value.theme} disabled={disabled} options={themeNames.map(theme => ({ value: theme, label: labels.themeName(theme, themes[theme].name) }))} onValueChange={theme => { if (themeNames.includes(theme as ThemeName)) onValueChange({ ...value, theme: theme as ThemeName }); }} />
    <SelectField label={labels.density} value={value.density ?? "default"} disabled={disabled} options={[{ value: "default", label: labels.defaultDensity }, { value: "compact", label: labels.compact }]} onValueChange={density => { if (density === "default" || density === "compact") onValueChange({ ...value, density }); }} />
    {locales.length ? <SelectField label={labels.locale} value={locales.find(locale => locale.value === value.locale)?.value ?? locales[0]?.value ?? ""} disabled={disabled} options={[...locales]} onValueChange={locale => { if (locales.some(option => option.value === locale)) onValueChange({ ...value, locale }); }} /> : null}
  </div></LocaleDirectionProvider>;
}
