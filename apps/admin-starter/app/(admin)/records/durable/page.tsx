import Link from "next/link";
import { EmptyState } from "@evenkit/ui";
import { DurableWorkspaceView } from "../../../../components/views/durable-workspace-view";
import { requireStarterSession } from "../../../../lib/auth/server";
import { durableDataEnabled } from "../../../../lib/workspace-data/server";

export const dynamic = "force-dynamic";
export default async function DurableWorkspacePage() {
  await requireStarterSession("/records/durable");
  return <main className="starter-page starter-standalone"><div className="starter-stack">
    <Link href="/records">Back to records</Link>
    {durableDataEnabled() ? <DurableWorkspaceView /> : <EmptyState titleAs="h1" title="Durable storage example" description="The starter is running without credentials. Enable the Supabase setup in docs/durable-workspace.md to try saved projects and private uploads. The existing demo remains available." />}
  </div></main>;
}
