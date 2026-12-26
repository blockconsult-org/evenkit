"use client";

import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { useRef, useState } from "react";
import {
  AiChatWorkflow, Button, SecuritySettings,
  type ActiveSession, type AiActionContext, type AiWorkflowConversation,
  type ApiKeyMetadata, type ConnectedApplication, type ToolExecution,
} from "@evenkit/ui";

// Demo adapter only. Replace these callbacks with authorized application requests.
function waitForDemo({ signal }: AiActionContext): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException("Cancelled", "AbortError")); return; }
    const timer = setTimeout(() => { signal.removeEventListener("abort", cancel); resolve(); }, 350);
    function cancel() { clearTimeout(timer); reject(new DOMException("Cancelled", "AbortError")); }
    signal.addEventListener("abort", cancel, { once: true });
  });
}
const initialConversation: AiWorkflowConversation = {
  id: "launch", title: "Prepare the launch checklist", messages: [
    { id: "question", role: "user", content: "Review the launch checklist and create a draft task." },
    { id: "answer", role: "assistant", content: "The checklist is ready. Please review the task before I create it.", tools: [
      { id: "search", title: "Search project notes", status: "success", input: "Launch checklist", output: "Found 3 project notes." },
      { id: "create", title: "Create launch task", status: "approval", input: "Title: Review launch checklist\nProject: Website", approvalDescription: "Create one draft task in the Website project?" },
      { id: "metrics", title: "Read release metrics", status: "error", error: "The metrics service did not respond." },
    ] },
  ],
};

export function AiWorkflowExample() {
  const [conversation, setConversation] = useState(initialConversation);
  const [modelId, setModelId] = useState("balanced");
  const [contextIds, setContextIds] = useState<string[]>(["project"]);
  const [failureReady, setFailureReady] = useState(false);
  const failNext = useRef(false);
  const sequence = useRef(0);
  async function request(context: AiActionContext) {
    await waitForDemo(context);
    if (failNext.current) { failNext.current = false; setFailureReady(false); throw new Error("The demo service is unavailable. Try again."); }
  }
  function updateTool(id: string, change: Partial<ToolExecution>) {
    setConversation(current => ({ ...current, messages: current.messages.map(message => message.tools ? { ...message, tools: message.tools.map(tool => tool.id === id ? { ...tool, ...change } : tool) } : message) }));
  }
  return <div className="pk-ai-security-example">
    <div className="pk-ai-security-demo-controls"><span>Local demo</span><Button variant="outline" size="sm" onClick={() => { failNext.current = true; setFailureReady(true); }}>Fail next action</Button><Button variant="ghost" size="sm" onClick={() => { setConversation({ id: `new-${++sequence.current}`, title: "New conversation", messages: [] }); failNext.current = false; setFailureReady(false); }}>New conversation</Button><Button variant="ghost" size="sm" onClick={() => { setConversation({ ...initialConversation, id: `launch-${++sequence.current}` }); failNext.current = false; setFailureReady(false); }}>Reset conversation</Button><span role="status">{failureReady ? "The next action will fail once." : ""}</span></div>
    <AiChatWorkflow contextKey="demo-account" conversation={conversation}
      models={[{ value: "balanced", label: "Balanced" }, { value: "reasoning", label: "Reasoning" }]}
      modelId={modelId} onModelChange={setModelId}
      contexts={[{ id: "project", label: "Project notes" }, { id: "docs", label: "Documentation" }]}
      contextIds={contextIds} onContextChange={setContextIds}
      onSend={async (input, context) => {
        await request(context);
        const number = ++sequence.current;
        setConversation(current => {
          const editAt = input.editMessageId ? current.messages.findIndex(message => message.id === input.editMessageId) : -1;
          const previous = editAt >= 0 ? current.messages.slice(0, editAt) : current.messages;
          return { ...current, messages: [...previous,
            { id: `user-${number}`, role: "user", content: input.content },
            { id: `assistant-${number}`, role: "assistant", content: `Saved your request with the ${input.modelId} model and ${input.contextIds.length} context source(s). This response comes from the local demo adapter.` },
          ] };
        });
      }}
      onRename={async (title, context) => { await request(context); setConversation(current => ({ ...current, title })); }}
      onArchive={async context => { await request(context); setConversation(current => ({ ...current, archived: true })); }}
      onFeedback={async (id, feedback, context) => { await request(context); setConversation(current => ({ ...current, messages: current.messages.map(message => message.id === id ? { ...message, feedback } : message) })); }}
      onToolAction={async (id, action, context) => {
        await request(context);
        if (action === "deny") { updateTool(id, { status: "denied" }); return; }
        updateTool(id, { status: "running" });
        await waitForDemo(context);
        updateTool(id, { status: "success", output: id === "create" ? "Draft task created in Website." : "Release metrics loaded." });
      }}
    />
  </div>;
}

const initialSessions: ActiveSession[] = [
  { id: "laptop", device: "MacBook Pro", location: "Vienna", lastActive: "Just now", current: true },
  { id: "phone", device: "iPhone", location: "Vienna", lastActive: "2 hours ago" },
];
const initialApplications: ConnectedApplication[] = [
  { id: "calendar", name: "Team Calendar", description: "Read your availability and create bookings.", status: "expired", account: "alex@example.com" },
  { id: "repository", name: "Source Control", description: "Read project repositories.", status: "connected", account: "alex" },
];
export function SecuritySettingsExample() {
  const [sessions, setSessions] = useState(initialSessions);
  const [apiKeys, setApiKeys] = useState<ApiKeyMetadata[]>([]);
  const [applications, setApplications] = useState(initialApplications);
  const [account, setAccount] = useState(1);
  const [failureReady, setFailureReady] = useState(false);
  const failNext = useRef(false);
  const sequence = useRef(0);
  async function request(context: AiActionContext) {
    await waitForDemo(context);
    if (failNext.current) { failNext.current = false; setFailureReady(false); throw new Error("The demo service is unavailable. Try again."); }
  }
  return <div className="pk-ai-security-example">
    <div className="pk-ai-security-demo-controls"><span>Local demo</span><Button variant="outline" size="sm" onClick={() => { failNext.current = true; setFailureReady(true); }}>Fail next action</Button><Button variant="ghost" size="sm" onClick={() => setApiKeys(current => current.some(key => key.id === "sample-deploy") ? current : [...current, { id: "sample-deploy", name: "Production deployments", prefix: "demo_deploy", createdAt: "12 November 2026", lastUsed: "10 minutes ago" }])}>Show sample key</Button><Button variant="ghost" size="sm" onClick={() => { setAccount(current => current + 1); setSessions(initialSessions); setApiKeys([]); setApplications(initialApplications); failNext.current = false; setFailureReady(false); }}>Reset account</Button><span role="status">{failureReady ? "The next action will fail once." : ""}</span></div>
    <SecuritySettings contextKey={`demo-account-${account}`} accountName="Demo workspace"
      sessions={sessions} apiKeys={apiKeys} applications={applications}
      onRevokeSession={async (id, context) => { await request(context); setSessions(current => current.filter(session => session.id !== id)); }}
      onCreateApiKey={async (name, context) => {
        await request(context);
        const id = `key-${++sequence.current}`;
        setApiKeys(current => [...current, { id, name, prefix: "demo", createdAt: "Today" }]);
        return { id, secret: `demo_only_not_a_credential_${id}` };
      }}
      onRevokeApiKey={async (id, context) => { await request(context); setApiKeys(current => current.filter(key => key.id !== id)); }}
      onApplicationAction={async (id, action, context) => { await request(context); setApplications(current => current.map(app => app.id === id ? { ...app, status: action === "disconnect" ? "disconnected" : "connected" } : app)); }}
      onDeleteAccount={request}
      deletionDescription="This demo resets no external account. In your application, show the account's deletion and retention policy here."
    />
  </div>;
}

export function AiSecurityPreview({ id }: { id: string }) {
  return id === "ai-workflows" ? <AiWorkflowExample /> : <SecuritySettingsExample />;
}
