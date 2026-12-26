"use client";

import type { ComponentPropsWithoutRef } from "react";
import type { DateOnly } from "./date-utils.js";
import { formatDateOnly, formatTimestamp, type DateFormatOptions, type TimestampFormatOptions } from "./formatting-utils.js";
import { useLocale, useLocaleDirection } from "./localization.js";

export interface FormattedDateProps extends Omit<ComponentPropsWithoutRef<"time">, "dateTime" | "children"> { value: DateOnly; options?: DateFormatOptions }
export function FormattedDate({ value, options, ...props }: FormattedDateProps) {
  const { locale } = useLocale();
  const dir = useLocaleDirection();
  return <time {...props} dir={props.dir ?? dir} dateTime={value}>{formatDateOnly(value, { ...options, locale: options?.locale ?? locale })}</time>;
}

export interface FormattedTimestampProps extends Omit<ComponentPropsWithoutRef<"time">, "dateTime" | "children"> { value: string; options: TimestampFormatOptions }
export function FormattedTimestamp({ value, options, ...props }: FormattedTimestampProps) {
  const { locale } = useLocale();
  const dir = useLocaleDirection();
  return <time {...props} dir={props.dir ?? dir} dateTime={value}>{formatTimestamp(value, { ...options, locale: options.locale ?? locale })}</time>;
}
