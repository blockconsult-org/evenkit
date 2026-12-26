import { useState } from "react";
import { ActionMessage, Button, FileTextIcon, FolderIcon, HelpCenter, ProductOnboarding, UsersIcon, searchItems, type HelpArticle, type SearchItem, type TourStep } from "@evenkit/ui";

const articles: readonly (SearchItem & HelpArticle)[] = [
  { id: "project", title: "Create your first project", group: "Projects", excerpt: "Name a project, choose its owner, and add the first task.", content: "## Start a project\n\n1. Open **Projects**.\n2. Choose **Create project**.\n3. Add a name and an owner, then save.\n\nAdd a task to track the next piece of work." },
  { id: "invite", title: "Invite a teammate", group: "Account", excerpt: "Add people to your workspace and choose the access they need.", content: "## Send an invitation\n\nOpen **Members**, choose **Invite**, and enter your teammate's email. Pick a role before sending.\n\nAn invitation stays pending until the recipient accepts it." },
  { id: "upload", title: "Upload project files", group: "Files", excerpt: "Attach documents and images to a project. Retry a failed upload.", content: "## Add a file\n\nOpen the project's **Files** tab. Choose a file or drag it onto the upload area.\n\nIf an upload fails, choose **Retry** on that file. Keep the page open until every file is saved." },
  { id: "billing", title: "Find your billing details", group: "Account", excerpt: "Review the billing contact and download invoices for your workspace.", content: "## Billing details\n\nWorkspace owners can open **Settings → Billing** to review the billing contact. Select an invoice to download it.\n\nContact support if an invoice is missing." },
  { id: "share", title: "Share a document", group: "Files", excerpt: "Choose who can read or edit a document before sharing it.", content: "## Share a document\n\nChoose **Share**, add a teammate, and select **Can read** or **Can edit**.\n\nYou can remove access from the same panel." },
  { id: "tasks", title: "Move a task between columns", group: "Projects", excerpt: "Drag a task or use its move controls to update project status.", content: "## Move a task\n\nDrag a task to another column or open its **Move** controls. You can use the keyboard to choose a destination.\n\nIf the move cannot be saved, the task returns to its previous position." },
  { id: "export", title: "Export a project report", group: "Projects", excerpt: "Choose a date range and download the report as a CSV file.", content: "## Export a report\n\nOpen **Reports**, choose a date range, and select **Export CSV**.\n\nOnly the data you have permission to view is included." },
  { id: "session", title: "Review active sessions", group: "Account", excerpt: "Check signed-in devices and revoke a session you no longer use.", content: "## Review devices\n\nOpen **Settings → Security**. Review your active sessions, then revoke any session you no longer need.\n\nRevoking your current session signs you out." },
];
const topics = ["Projects", "Account", "Files"];
const categories = topics.map(group => ({ id: group, label: group, articles: articles.filter(article => article.group === group) }));
const facets = topics.map(group => ({ id: group, label: group, count: articles.filter(article => article.group === group).length }));
const tour: readonly TourStep[] = [
  { id: "projects", title: "Your project list", description: "Create a project to group tasks and documents. The project list stays available from your workspace.", target: "#onboarding-project-target" },
  { id: "documents", title: "Project documents", description: "Keep files and project notes together. This step can be skipped if your workspace does not use documents.", target: "#onboarding-document-target" },
  { id: "team", title: "Your teammates", description: "Invite people when you are ready to work together. The checklist will remember your place.", target: "#onboarding-team-target" },
];
function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException("Cancelled", "AbortError")); return; }
    const abort = () => { clearTimeout(timer); reject(new DOMException("Cancelled", "AbortError")); };
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, ms);
    signal.addEventListener("abort", abort, { once: true });
  });
}

function HelpCenterExample() {
  const [searchFailure, setSearchFailure] = useState(false);
  const [articleFailure, setArticleFailure] = useState(false);
  const [supportFailure, setSupportFailure] = useState(false);
  return <div style={{ display: "grid", gap: "var(--pk-space-6)" }}>
    <HelpCenter contextKey="help-demo-v1" categories={categories} facets={facets} pageSize={4} onSearch={async query => {
      // This demo provider can finish after cancellation, so stale-result protection is visible.
      await new Promise(resolve => setTimeout(resolve, query.query.toLowerCase().includes("billing") ? 650 : 100));
      if (searchFailure) { setSearchFailure(false); throw new Error("Search is unavailable. Try again."); }
      return searchItems(articles, query);
    }} onLoadArticle={async (id, { signal }) => {
      await wait(150, signal);
      if (articleFailure) { setArticleFailure(false); throw new Error("This article could not be loaded. Try again."); }
      const article = articles.find(item => item.id === id);
      if (!article) throw new Error("This article is no longer available.");
      return article;
    }} onContact={async (_values, { signal }) => {
      await wait(300, signal);
      if (supportFailure) { setSupportFailure(false); throw new Error("Support is unavailable. Your message has been kept so you can try again."); }
      return { reference: "DEMO-2048", message: "This example saved your request for this session." };
    }} />
    <div className="pk-help-actions" aria-label="Example controls" style={{ paddingBlockStart: "var(--pk-space-5)", borderBlockStart: "var(--pk-border-width-hairline) solid var(--pk-color-border)" }}><Button variant="outline" size="sm" aria-pressed={searchFailure} onClick={() => setSearchFailure(value => !value)}>Fail next search</Button><Button variant="outline" size="sm" aria-pressed={articleFailure} onClick={() => setArticleFailure(value => !value)}>Fail next article</Button><Button variant="outline" size="sm" aria-pressed={supportFailure} onClick={() => setSupportFailure(value => !value)}>Fail next support request</Button></div>
  </div>;
}

function ProductOnboardingExample() {
  const [showDocuments, setShowDocuments] = useState(true);
  const [failAction, setFailAction] = useState(false);
  const [status, setStatus] = useState("");
  return <div style={{ display: "grid", gap: "var(--pk-space-6)", containerType: "inline-size" }}>
    <nav className="pk-onboarding-workspace" aria-label="Workspace shortcuts"><span>Workspace</span><div className="pk-onboarding-workspace-links"><Button variant="ghost" size="sm" startIcon={<FolderIcon />} id="onboarding-project-target" onClick={() => setStatus("The Projects page is open in this example.")}>Projects</Button>{showDocuments ? <Button variant="ghost" size="sm" startIcon={<FileTextIcon />} id="onboarding-document-target" onClick={() => setStatus("The Documents page is open in this example.")}>Documents</Button> : null}<Button variant="ghost" size="sm" startIcon={<UsersIcon />} id="onboarding-team-target" onClick={() => setStatus("The Members page is open in this example.")}>Members</Button></div></nav>
    {status ? <ActionMessage tone="info">{status}</ActionMessage> : null}
    <ProductOnboarding contextKey="onboarding-demo-v1" storageKey="evenkit.demo.onboarding.v1" tourSteps={tour} labels={{ tourDescription: "Find your projects, documents and teammates." }} items={[
      { id: "project", title: "Create a project", description: "Start with a project for your next piece of work.", actionLabel: "Create sample project", help: "A project groups tasks and documents. You can rename it later." },
      { id: "team", title: "Invite a teammate", description: "Choose who can work on this project.", actionLabel: "Add sample teammate", help: "In your application, this action can open the existing invitation form." },
      { id: "document", title: "Add a document", description: "Keep a note or file with the project.", actionLabel: "Add sample document", help: "Use the document workspace or upload flow to add your own files." },
    ]} onAction={async (id, { signal }) => {
      await wait(250, signal);
      if (failAction) { setFailAction(false); throw new Error("The setup action could not be saved. Try again."); }
      setStatus(id === "project" ? "Sample project created." : id === "team" ? "Sample teammate added." : "Sample document added.");
      return true;
    }} />
    <div className="pk-help-actions" aria-label="Example controls" style={{ paddingBlockStart: "var(--pk-space-5)", borderBlockStart: "var(--pk-border-width-hairline) solid var(--pk-color-border)" }}><Button variant="outline" size="sm" onClick={() => setShowDocuments(value => !value)}>{showDocuments ? "Hide document target" : "Show document target"}</Button><Button variant="outline" size="sm" aria-pressed={failAction} onClick={() => setFailAction(value => !value)}>Fail next setup action</Button></div>
  </div>;
}

export function SearchOnboardingPreview({ id }: { id: string }) {
  return id === "help-center" ? <HelpCenterExample /> : <ProductOnboardingExample />;
}
