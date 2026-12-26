export interface AdminShellLabels {
  navigation: string; skipToContent: string; sidebar: string; resizeSidebar: string;
  expanded: string; collapsed: string; hidden: string;
  minimiseSidebar: string; hideSidebar: string; expandSidebar: string;
  openNavigation: string; closeNavigation: string; drawerDescription: string; sidebarDisplay: string;
}

declare module "./localization.js" { interface KitMessageCatalog { adminShell: AdminShellLabels } }

export const defaultAdminShellLabels: AdminShellLabels = {
  navigation: "Main navigation", skipToContent: "Skip to main content", sidebar: "Application sidebar", resizeSidebar: "Resize sidebar",
  expanded: "Expanded", collapsed: "Collapsed", hidden: "Hidden",
  minimiseSidebar: "Minimise sidebar", hideSidebar: "Hide sidebar", expandSidebar: "Expand sidebar",
  openNavigation: "Open navigation", closeNavigation: "Close navigation", drawerDescription: "Choose a page in this application.", sidebarDisplay: "Sidebar display",
};
