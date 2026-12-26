const preferences = ["theme", "appearance", "shape", "sidebar", "sections"] as const;
type Preference = typeof preferences[number];
export const preferenceEvent = "evenkit:preference";

export function savePreference(key: Preference, value: string) {
  try {
    localStorage.setItem(`evenkit.catalog.${key}`, value);
    // The browser's storage event only reaches other tabs.
    window.dispatchEvent(new Event(preferenceEvent));
  } catch {
    // The active view still works when storage is disabled or full.
  }
}

// Include keys read by older versions of the catalog, without clearing unrelated site data.
const settingKeys = new Set(preferences.flatMap(name => [`evenkit.catalog.${name}`, `project-kit.catalog.${name}`]));
const demoKeys = new Set([
  "evenkit.catalog.document-editor.draft", "evenkit.catalog.document-editor.saved",
  "evenkit.catalog.onboarding.v1", "evenkit.demo.onboarding.v1", "evenkit.demo.appearance",
  "evenkit.example.project-board.v1", "evenkit.scheduler.demo.v1",
]);

export type StorageGroup = "settings" | "demos";

export function storedKeys(): Record<StorageGroup, string[]> {
  const keys: Record<StorageGroup, string[]> = { settings: [], demos: [] };
  for (const key of Object.keys(localStorage)) {
    if (settingKeys.has(key)) keys.settings.push(key);
    const catalogTable = key.startsWith("evenkit.table-views:[1,") &&
      key.includes(',"catalog-user",') && key.endsWith(',"project-directory","1"]');
    if (demoKeys.has(key) || key.startsWith("evenkit.catalog.workspace.draft:") || catalogTable) {
      keys.demos.push(key);
    }
  }
  return keys;
}
