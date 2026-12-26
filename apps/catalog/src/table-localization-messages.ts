import { formatNumber, type LocaleMessages } from "@evenkit/ui";

export const tableLocalizationMessages: Record<"en" | "de" | "ar", LocaleMessages> = {
  en: {},
  de: {
    dataTable: {
      search: "Datensätze suchen", searchPlaceholder: "Suchen…", clearSearch: "Suche löschen", rowsPerPage: "Zeilen pro Seite",
      loading: "Datensätze werden geladen…", unavailable: "Datensätze nicht verfügbar", updating: "Datensätze werden aktualisiert…", failedTitle: "Datensätze konnten nicht geladen werden", retry: "Erneut versuchen",
      selectPage: "Alle Zeilen dieser Seite auswählen", selectRow: label => `${label} auswählen`, sortColumn: label => `Nach ${label} sortieren`,
      selectedCount: (count, locale) => `${formatNumber(count, { locale })} ausgewählt`,
      range: (start, end, total, locale) => total === 0 ? "Keine Datensätze" : `${formatNumber(start, { locale })}–${formatNumber(end, { locale })} von ${formatNumber(total, { locale })} Datensätzen`,
      page: (current, count, locale) => `Seite ${formatNumber(current, { locale })} von ${formatNumber(count, { locale })}`,
    },
    tableExpansion: { column: "Zeilendetails", toggle: (label, expanded) => `${expanded ? "Details schließen" : "Details öffnen"}: ${label}`, details: label => `Details zu ${label}` },
    tableRowDetails: { region: "Zeilendetails", loading: "Details werden geladen…", failed: "Details konnten nicht geladen werden.", retry: "Details erneut laden" },
    tableWindow: { goTo: "Zeile dieser Seite aufrufen", jump: "Zeile aufrufen", showAll: "Alle Zeilen dieser Seite anzeigen", showWindow: "Sichtbare Zeilen rendern" },
    savedTableViews: { saved: "Ansicht gespeichert.", updated: "Ansicht aktualisiert.", renamed: "Ansicht umbenannt.", removed: "Ansicht gelöscht.", applied: name => `${name} angewendet.` },
    remoteTable: { invalidPage: "Der Server hat eine ungültige Seite oder Anzahl geliefert.", failed: "Datensätze konnten nicht geladen werden." },
    bulkActionBar: { selectedRecords: "Ausgewählte Datensätze", selected: (count, locale) => `${formatNumber(count, { locale })} ausgewählt`, clear: "Auswahl löschen" },
    columnSettings: { label: "Darstellung", title: "Darstellung", description: "Spalten und Zeilenabstände festlegen.", columns: "Sichtbare Spalten", density: "Zeilenabstand", defaultDensity: "Standard", compactDensity: "Kompakt" },
    inlineEdit: { save: "Speichern", cancel: "Abbrechen", saving: "Änderungen werden gespeichert…", saved: "Änderungen gespeichert." },
  },
  ar: {
    dataTable: { loading: "جارٍ تحميل السجلات…", unavailable: "السجلات غير متاحة", failedTitle: "تعذر تحميل السجلات", retry: "حاول مرة أخرى", rowsPerPage: "صفوف في الصفحة",
      selectedCount: (count, locale) => `${formatNumber(count, { locale })} محدد`,
      range: (start, end, total, locale) => `${formatNumber(start, { locale })}–${formatNumber(end, { locale })} من ${formatNumber(total, { locale })}`,
    },
    remoteTable: { invalidPage: "أعاد الخادم صفحة أو عددًا غير صالح.", failed: "تعذر تحميل السجلات." },
    tableExpansion: { column: "تفاصيل الصف", toggle: (label, expanded) => `${expanded ? "إخفاء" : "عرض"} تفاصيل ${label}`, details: label => `تفاصيل ${label}` },
    columnSettings: { label: "إعدادات العرض", title: "إعدادات العرض", density: "تباعد الصفوف", defaultDensity: "افتراضي", compactDensity: "مضغوط" },
    savedTableViews: { saved: "تم حفظ العرض.", applied: name => `تم تطبيق ${name}.` },
  },
};
