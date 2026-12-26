import type { CatalogEntry } from "./catalog-types.js";

export const localizationEntry: CatalogEntry = {
  id: "localization", name: "Localization", group: "Foundations", inventoryIds: ["A12"],
  description: "Scope interface labels, number formats, and text direction, including nested overrides and dialogs.",
  tags: ["locale", "translation", "language", "rtl", "direction", "A12"],
  source: "React context · application-owned dictionaries",
  sourceUrl: "https://react.dev/reference/react/createContext",
  usage: `"use client";

import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { useState } from "react";
import {
  Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
  InlineEdit, LocaleProvider, useLocale, type InlineEditSnapshot, type LocaleMessages,
} from "@evenkit/ui";

// Function messages belong in a client module when using React Server Components.
const messages: LocaleMessages = {
  inlineEdit: {
    edit: "تعديل", editLabel: label => "تعديل " + label, save: "حفظ", cancel: "إلغاء",
    saved: "تم حفظ التغييرات.", cancelled: "تم إلغاء التغييرات.",
  },
};

function ProjectDialog() {
  const { locale, dir } = useLocale();
  const [saved, setSaved] = useState<InlineEditSnapshot>({ value: "ورشة العمل", revision: 1 });
  return <Dialog>
    <DialogTrigger asChild><Button>فتح المشروع</Button></DialogTrigger>
    <DialogContent dir={dir} lang={locale} closeLabel="إغلاق التفاصيل">
      <DialogHeader><DialogTitle>تفاصيل المشروع</DialogTitle><DialogDescription>عدّل اسم المشروع.</DialogDescription></DialogHeader>
      <InlineEdit {...saved} contextKey="project" label="اسم المشروع" onCommit={setSaved}
        onSave={(value, context) => ({ status: "saved", value, revision: Number(context.revision) + 1 })} />
    </DialogContent>
  </Dialog>;
}

export function LocalizedProject() {
  return <LocaleProvider locale="ar" dir="rtl" messages={messages}>
    <section lang="ar" dir="rtl"><ProjectDialog /></section>
  </LocaleProvider>;
}
`,
};
