import { entries, type CatalogEntry } from "./catalog-data";
import { catalogSections, sectionForEntry, type CatalogSection } from "./catalog-navigation";

export const byId = new Map(entries.map(entry => [entry.id, entry]));
export const bySection = new Map(catalogSections.map(section => [
  section.id, section.entryIds.map(id => byId.get(id)!),
]));
export const orderedEntries = catalogSections.flatMap(section => bySection.get(section.id)!);
export const alphabeticalEntries = [...entries].sort((a, b) => a.name.localeCompare(b.name, "en"));

export function sectionPath(section: CatalogSection) {
  return `catalog-${section.id}`;
}

export function sectionAt(path: string) {
  return catalogSections.find(section => sectionPath(section) === path);
}

export function isCatalogPath(path: string) {
  return path === "catalog" || path === "catalog-all" || byId.has(path) || !!sectionAt(path);
}

function normalize(text: string) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const searchIndex = alphabeticalEntries.map(entry => {
  const name = normalize(entry.name);
  const keywords = normalize([entry.id, ...entry.tags, ...(entry.inventoryIds ?? [])].join(" "));
  const section = normalize(sectionForEntry(entry.id)?.label ?? "");
  const terms = normalize([name, keywords, section, entry.group, entry.description].join(" ")).split(" ");
  return { entry, name, keywords, section, terms };
});

// Search words independently, but prefer an exact name to matches in example copy.
export function findEntries(query: string): readonly CatalogEntry[] {
  const term = normalize(query);
  if (!term) return [];
  const words = term.split(" ");
  return searchIndex.flatMap(({ entry, name, keywords, section, terms }) => {
    if (!words.every(word => name.includes(word) || terms.some(candidate => candidate.startsWith(word)))) return [];
    const rank = name === term ? 0 : name.startsWith(term) ? 1 : name.includes(term) ? 2
      : words.every(word => name.includes(word)) ? 3 : keywords.includes(term) ? 4 : section.includes(term) ? 5 : 6;
    return [{ entry, rank }];
  }).sort((a, b) => a.rank - b.rank).map(match => match.entry);
}
