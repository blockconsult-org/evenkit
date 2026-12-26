"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { DirectionProvider as BaseDirectionProvider, useDirection as useBaseDirection } from "@base-ui/react/direction-provider";
import { DirectionProvider as RadixDirectionProvider, useDirection as useRadixDirection } from "@radix-ui/react-direction";
import { formatDateOnly, formatFileSize, formatNumber, formatTimestamp, type DateFormatOptions, type TimestampFormatOptions } from "./formatting-utils.js";

export type KitDirection = "ltr" | "rtl";
export interface CommonLabels { required: string; optional: string }

/** Components add their typed message namespaces through module augmentation. */
export interface KitMessageCatalog { common: CommonLabels }
export type LocaleMessages = { [Key in keyof KitMessageCatalog]?: Partial<KitMessageCatalog[Key]> };
export interface LocaleConfiguration { locale: string; dir: KitDirection }
interface LocaleContextValue extends LocaleConfiguration { messages: LocaleMessages; nativeDirection: KitDirection | "auto" }

export interface LocaleProviderProps {
  /** BCP 47 locale. Omitted values inherit; the root default is en-US. */
  locale?: string;
  /** Direction is independent of locale. The root default is ltr. */
  dir?: KitDirection;
  messages?: LocaleMessages;
  children?: ReactNode;
}

const defaultLocale: LocaleContextValue = { locale: "en-US", dir: "ltr", nativeDirection: "ltr", messages: {} };
const LocaleContext = createContext<LocaleContextValue | null>(null);
export const defaultCommonLabels: Readonly<CommonLabels> = Object.freeze({ required: "Required", optional: "Optional" });

function mergeDefined<T extends object>(base: T, ...sources: readonly (Partial<T> | undefined)[]): T {
  const result = { ...base };
  for (const source of sources) {
    if (!source) continue;
    for (const key of Object.keys(source) as (keyof T)[]) {
      const value = source[key];
      if (value !== undefined) Object.defineProperty(result, key, { value, enumerable: true, writable: true, configurable: true });
    }
  }
  return result;
}

function mergeMessages(inherited: LocaleMessages, supplied: LocaleMessages | undefined): LocaleMessages {
  const result = { ...inherited };
  if (!supplied) return result;
  function mergeNamespace<Key extends keyof KitMessageCatalog>(key: Key) {
    const messages = supplied?.[key];
    if (messages !== undefined) result[key] = mergeDefined<Partial<KitMessageCatalog[Key]>>(inherited[key] ?? {}, messages);
  }
  for (const key of Object.keys(supplied) as (keyof KitMessageCatalog)[]) mergeNamespace(key);
  return result;
}

/** Context-only scope; it does not add markup or mutate document attributes. */
export function LocaleProvider({ locale, dir, messages, children }: LocaleProviderProps) {
  const parent = useContext(LocaleContext) ?? defaultLocale;
  const value = useMemo<LocaleContextValue>(() => {
    const resolvedLocale = locale === undefined ? parent.locale : Intl.getCanonicalLocales(locale)[0];
    if (!resolvedLocale) throw new RangeError("LocaleProvider requires a nonempty BCP 47 locale.");
    return { locale: resolvedLocale, dir: dir ?? parent.dir, nativeDirection: dir ?? parent.nativeDirection, messages: mergeMessages(parent.messages, messages) };
  }, [locale, dir, messages, parent]);
  return <LocaleContext value={value}>
    <RadixDirectionProvider dir={value.dir}><BaseDirectionProvider direction={value.dir}>{children}</BaseDirectionProvider></RadixDirectionProvider>
  </LocaleContext>;
}

/** Locale and direction inherit independently. A fallback preserves legacy defaults outside a scope. */
export function useLocale(fallbackLocale = "en-US"): LocaleConfiguration {
  const context = useContext(LocaleContext);
  const locale = context?.locale ?? fallbackLocale;
  const dir = context?.dir ?? defaultLocale.dir;
  return useMemo(() => ({ locale, dir }), [locale, dir]);
}

/** Undefined outside a configured scope so existing native DOM direction can inherit. */
export function useLocaleDirection(): KitDirection | undefined {
  const direction = useContext(LocaleContext)?.nativeDirection;
  return direction === "auto" ? undefined : direction;
}

/** Scope a component's direction without creating default locale state when no direction is configured. */
export function LocaleDirectionProvider({ dir, children }: { dir?: string | undefined; children?: ReactNode }) {
  const parent = useContext(LocaleContext);
  const baseDirection = useBaseDirection();
  const radixDirection = useRadixDirection();
  const value = useMemo<LocaleContextValue | null>(() => {
    if (dir === "auto") return { ...(parent ?? defaultLocale), nativeDirection: "auto" };
    if (dir === "ltr" || dir === "rtl") return { ...(parent ?? defaultLocale), dir, nativeDirection: dir };
    return parent;
  }, [parent, dir]);
  return <LocaleContext value={value}>
    <RadixDirectionProvider dir={value?.dir ?? radixDirection}><BaseDirectionProvider direction={value?.dir ?? baseDirection}>{children}</BaseDirectionProvider></RadixDirectionProvider>
  </LocaleContext>;
}

/** Instance overrides win over provider messages; undefined never erases a fallback. */
export function useComponentLabels<Key extends keyof KitMessageCatalog>(
  namespace: Key,
  defaults: KitMessageCatalog[Key],
  overrides?: Partial<KitMessageCatalog[Key]>,
): KitMessageCatalog[Key] {
  const { messages } = useContext(LocaleContext) ?? defaultLocale;
  return useMemo(() => mergeDefined(defaults, messages[namespace], overrides), [defaults, messages, namespace, overrides]);
}

export interface LocaleFormatters {
  formatNumber: typeof formatNumber;
  formatDateOnly: typeof formatDateOnly;
  formatTimestamp: typeof formatTimestamp;
  formatFileSize: typeof formatFileSize;
}

/** Existing pure formatters bound to this scope. Explicit option locales still win. */
export function useLocaleFormatters(): LocaleFormatters {
  const { locale } = useLocale();
  return useMemo(() => ({
    formatNumber: (value: number, options?: Intl.NumberFormatOptions & { locale?: string }) => formatNumber(value, { ...options, locale: options?.locale ?? locale }),
    formatDateOnly: (value: string, options?: DateFormatOptions) => formatDateOnly(value, { ...options, locale: options?.locale ?? locale }),
    formatTimestamp: (value: string | Date, options: TimestampFormatOptions) => formatTimestamp(value, { ...options, locale: options.locale ?? locale }),
    formatFileSize: (value: number, options?: { locale?: string; base?: 1000 | 1024 }) => formatFileSize(value, { ...options, locale: options?.locale ?? locale }),
  }), [locale]);
}
