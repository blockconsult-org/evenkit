import type { LocaleMessages } from "@evenkit/ui";

export const shellLocalizationMessages: Record<"de" | "ar", LocaleMessages> = {
  de: { adminShell: {
    navigation: "Hauptnavigation", skipToContent: "Zum Hauptinhalt", sidebar: "Seitenleiste der Anwendung", resizeSidebar: "Breite der Seitenleiste ändern",
    expanded: "Erweitert", collapsed: "Verkleinert", hidden: "Ausgeblendet",
    minimiseSidebar: "Seitenleiste verkleinern", hideSidebar: "Seitenleiste ausblenden", expandSidebar: "Seitenleiste erweitern",
    openNavigation: "Navigation öffnen", closeNavigation: "Navigation schließen", drawerDescription: "Wählen Sie eine Seite in dieser Anwendung.", sidebarDisplay: "Darstellung der Seitenleiste",
  } },
  ar: { adminShell: {
    navigation: "التنقل الرئيسي", skipToContent: "انتقل إلى المحتوى الرئيسي", sidebar: "الشريط الجانبي للتطبيق", resizeSidebar: "تغيير عرض الشريط الجانبي",
    expanded: "موسّع", collapsed: "مصغّر", hidden: "مخفي",
    minimiseSidebar: "تصغير الشريط الجانبي", hideSidebar: "إخفاء الشريط الجانبي", expandSidebar: "توسيع الشريط الجانبي",
    openNavigation: "فتح التنقل", closeNavigation: "إغلاق التنقل", drawerDescription: "اختر صفحة في هذا التطبيق.", sidebarDisplay: "عرض الشريط الجانبي",
  } },
};
