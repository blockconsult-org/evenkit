import type { CatalogEntry } from "./catalog-types.js";
import { aiSecurityExampleSource as exampleSource } from "./workflow-example-sources.js";

export const aiSecurityEntries: readonly CatalogEntry[] = [
  {
    id: "ai-workflows", name: "AI chat workflows", group: "Compositions",
    description: "Tool approvals and recovery, model and context selection, editable messages, feedback, and conversation management.",
    tags: ["ai", "chat", "approval", "tools", "retry", "model", "context"],
    source: "Original Evenkit callback-driven workflow composition",
    sourceUrl: "https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html",
    usage: exampleSource,
  },
  {
    id: "security-settings", name: "Security and integrations", group: "Compositions",
    description: "Session revocation, API key creation with one-time reveal, connected applications, and account deletion with application callbacks.",
    tags: ["security", "sessions", "api keys", "integrations", "account", "revoke"],
    source: "Original Evenkit settings and confirmation composition",
    sourceUrl: "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/",
    usage: exampleSource,
  },
];
