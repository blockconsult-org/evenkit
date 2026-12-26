import { CommandPalette, type CommandPaletteProps } from "@evenkit/ui";
import { findEntries, orderedEntries } from "./catalog-index";
import { navigationIcons, sectionForEntry } from "./catalog-navigation";

// CommandPalette accepts an async provider for pre-ranked results. The index
// stays local and is loaded only when the visitor opens search or the catalog.
async function search(query: string) {
  const matches = query.trim() ? findEntries(query) : orderedEntries;
  return matches.map(({ id, name, group }) => ({
    id, label: name, href: `#${id}`, icon: navigationIcons[id], group: sectionForEntry(id)?.label ?? group,
  }));
}

export default function CatalogSearch(props: Pick<CommandPaletteProps, "open" | "onOpenChange">) {
  return <CommandPalette {...props} search={search} debounceMs={0} title="Search catalog" searchLabel="Find an example"
    description="Search components, design tokens, and layouts by name or keyword." />;
}
