import { formatNumber, type LocaleMessages } from "@evenkit/ui";

export const commandLocalizationMessages: Record<"en" | "de" | "ar", LocaleMessages> = {
  en: {},
  de: {
    commandPalette: {
      title: "Suche und Befehle", description: "Öffnen Sie eine Seite oder wählen Sie eine Aktion.", search: "Befehle suchen", empty: "Keine Ergebnisse. Versuchen Sie eine andere Suche.", loading: "Suche läuft…", retry: "Erneut versuchen", results: "Suchergebnisse", defaultGroup: "Befehle", unavailable: "Suche nicht verfügbar", failedTitle: "Die Suche konnte nicht abgeschlossen werden", failed: "Die Suche konnte nicht abgeschlossen werden.",
      count: (count, locale) => `${formatNumber(count, { locale })} ${count === 1 ? "Ergebnis" : "Ergebnisse"}`, move: "Navigieren", open: "Öffnen", close: "Schließen", enterKey: "Eingabe", escapeKey: "Esc",
    },
    stepIndicator: { label: "Fortschritt", complete: "Abgeschlossen", current: "Aktueller Schritt", error: "Prüfung erforderlich", upcoming: "Als Nächstes" },
    dialog: { close: "Dialog schließen" },
  },
  ar: {
    commandPalette: {
      title: "البحث والأوامر", search: "البحث عن أوامر", loading: "جارٍ البحث…", retry: "حاول مرة أخرى", defaultGroup: "الأوامر", unavailable: "البحث غير متاح", failedTitle: "تعذر إكمال البحث", failed: "تعذر إكمال البحث.",
      count: (count, locale) => `${formatNumber(count, { locale })} نتائج`, move: "تنقل", open: "افتح", close: "أغلق",
    },
    stepIndicator: { label: "التقدم", complete: "مكتمل", current: "الخطوة الحالية", error: "تحتاج إلى مراجعة", upcoming: "قادم" },
    dialog: { close: "إغلاق النافذة" },
  },
};
