import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

// Run from a server scheduler with its secret supplied by the deployment environment.
const url = z.url().parse(process.env.SUPABASE_URL);
const key = z.string().min(1).parse(process.env.SUPABASE_SERVICE_ROLE_KEY);
const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const { data, error } = await client.rpc("evenkit_cleanup_uploads");
if (error) throw new Error("Cleanup candidates could not be loaded.");
const candidates = z.array(z.object({ id: z.uuid(), workspace_id: z.uuid(), owner_id: z.uuid(), state: z.literal("cancelled"), object_path: z.string() })).parse(data);
let removed = 0;
for (const file of candidates) {
  if (file.object_path !== `${file.workspace_id}/${file.owner_id}/${file.id}`) throw new Error("Cleanup returned an invalid storage path.");
  const { error: removalError } = await client.storage.from("evenkit-workspace-files").remove([file.object_path]);
  if (!removalError) removed += 1;
}
console.log(JSON.stringify({ checked: candidates.length, removed, pending: candidates.length - removed }));
if (removed !== candidates.length) process.exitCode = 1;
