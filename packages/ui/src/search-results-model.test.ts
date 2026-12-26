import { describe, expect, it } from "vitest";
import { highlightSearchText, searchItems, type SearchItem } from "./search-results-model.js";
import { normalizeOnboardingProgress } from "./product-onboarding-model.js";

describe("help search data", () => {
  it("treats markup and regular-expression punctuation as literal text while preserving every character", () => {
    const source = "<script>alert('x')</script> [draft] A+B a+b";
    const parts = highlightSearchText(source, "[draft] A+B");
    expect(parts.map(part => part.text).join("")).toBe(source);
    expect(parts.filter(part => part.matched).map(part => part.text)).toEqual(["[draft]", "A+B", "a+b"]);
    expect(highlightSearchText("İstanbul needs a team", "team").filter(part => part.matched)).toEqual([{ text: "team", matched: true }]);
  });
  it("applies all query words, facet union and pagination without changing the dataset", () => {
    const items: readonly SearchItem[] = [
      { id: "a", title: "Upload a document", excerpt: "Attach a project file", group: "Files" },
      { id: "b", title: "Share a document", excerpt: "Give the project team access", group: "Files" },
      { id: "c", title: "Create a project", excerpt: "Add the first document", group: "Projects" },
    ];
    expect(searchItems(items, { query: "document project", facets: ["Files"], page: 2, pageSize: 1 })).toEqual({ total: 2, items: [items[1]] });
    expect(searchItems(items, { query: "", facets: ["Files", "Projects"], page: 1, pageSize: 10 }).total).toBe(3);
    expect(searchItems(items, { query: "missing", facets: [], page: 1, pageSize: 10 })).toEqual({ total: 0, items: [] });
    expect(items.map(item => item.id)).toEqual(["a", "b", "c"]);
  });
});

describe("onboarding persisted progress", () => {
  it("drops unknown and duplicate IDs and rejects truthy values from storage", () => {
    expect(normalizeOnboardingProgress({ version: 1, completedIds: ["project", "project", "old-task", 3], tourStepId: "old-step", tourCompleted: "true", dismissed: 1 }, ["project"], ["welcome", "files"])).toEqual({ version: 1, completedIds: ["project"], tourStepId: "welcome", tourCompleted: false, dismissed: false });
  });
  it("restores a known step and ignores unsupported schema versions", () => {
    const saved = { version: 1, completedIds: ["project"], tourStepId: "files", tourCompleted: true, dismissed: true };
    expect(normalizeOnboardingProgress(saved, ["project"], ["welcome", "files"])).toEqual(saved);
    expect(normalizeOnboardingProgress({ ...saved, version: 2 }, ["project"], ["welcome"])).toEqual({ version: 1, completedIds: [], tourStepId: "welcome", tourCompleted: false, dismissed: false });
    expect(normalizeOnboardingProgress(null, [], []).tourStepId).toBeNull();
  });
});
