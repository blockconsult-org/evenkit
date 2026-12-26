import type { CatalogEntry } from "./catalog-types.js";

export const searchOnboardingEntries: readonly CatalogEntry[] = [
  {
    id: "help-center", name: "Search & help center", group: "Compositions",
    description: "Search topics with facets, grouped matches and pagination. Read articles and send support requests with retry and cancellation.",
    tags: ["search", "facets", "help", "knowledge base", "support", "pagination"],
    source: "Original Evenkit composition · application-owned search and support",
    sourceUrl: "https://developer.mozilla.org/en-US/docs/Web/API/AbortController",
    usage: `"use client";
import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { HelpCenter, searchItems, type HelpArticle, type SearchItem, type SupportSender } from "@evenkit/ui";

const articles: readonly (HelpArticle & SearchItem)[] = [
  { id: "start", title: "Create a project", group: "Projects", excerpt: "Name a project and add its first task.", content: "## Create a project\\n\\nChoose **New project**, enter a name, and save." },
  { id: "invite", title: "Invite a teammate", group: "Account", excerpt: "Give a teammate access to your workspace.", content: "Open **Members** and choose **Invite**." },
];

export function HelpPage({ sendSupport }: { sendSupport: SupportSender }) {
  return <HelpCenter contextKey="workspace-help-v1"
    categories={[{ id: "projects", label: "Projects", articles: articles.filter(article => article.group === "Projects") }, { id: "account", label: "Account", articles: articles.filter(article => article.group === "Account") }]}
    facets={[{ id: "Projects", label: "Projects" }, { id: "Account", label: "Account" }]}
    onSearch={async (query, { signal }) => { signal.throwIfAborted(); return searchItems(articles, query); }}
    onLoadArticle={async (id, { signal }) => {
      signal.throwIfAborted();
      const article = articles.find(item => item.id === id);
      if (!article) throw new Error("Article not found.");
      return article;
    }} onContact={sendSupport} />;
}
// sendSupport validates and authorizes the request on the server, and returns a reference.
// Replace onSearch/onLoadArticle with server callbacks for larger knowledge bases.
`,
  },
  {
    id: "product-onboarding", name: "Product onboarding", group: "Compositions",
    description: "A resumable setup checklist, contextual help, and guided tours that handle missing page targets.",
    tags: ["onboarding", "tour", "checklist", "help", "progress", "setup"],
    source: "Original Evenkit composition · local progress and application callbacks",
    sourceUrl: "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/",
    usage: `"use client";
import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { Button, ProductOnboarding } from "@evenkit/ui";

interface SetupProps {
  accountId: string;
  createProject: (context: { signal: AbortSignal }) => Promise<void>;
}
export function WorkspaceSetup({ accountId, createProject }: SetupProps) {
  return <>
    <Button id="project-shortcut" onClick={() => { window.location.hash = "projects"; }}>Projects</Button>
    <ProductOnboarding contextKey={accountId} storageKey={"setup:v1:" + accountId}
      items={[{ id: "project", title: "Create a project", description: "Group your tasks and documents.", actionLabel: "Create project", help: "You can change the project name later." }]}
      tourSteps={[{ id: "projects", title: "Your projects", description: "Open this list to find your project work.", target: "#project-shortcut" }]}
      onAction={async (_id, context) => { await createProject(context); context.signal.throwIfAborted(); return true; }} />
  </>;
}
// Return false from onAction when it opens another page without completing setup.
// Pass item.completed from the server when it must override local progress.
// The existing form wizard can run inside an onAction flow.
`,
  },
];
