import "server-only";
import { createClient } from "@supabase/supabase-js";
import { isSameOrigin, verifyAccess } from "@evenkit/auth-next/server";
import { z } from "zod";
import { starterEligibility, starterServerClient } from "../auth/server";
import { starterAuthSettings } from "../auth/settings";
import { WorkspaceDataError, uploadSchema, type PreparedUpload } from "./contracts";
import { isExistingObjectError, privateBucket, type UploadStore } from "./storage";

export function durableDataEnabled(): boolean {
  const mode = process.env.EVENKIT_DATA_MODE ?? "demo";
  if (mode !== "demo" && mode !== "supabase") throw new Error("EVENKIT_DATA_MODE must be demo or supabase.");
  return mode === "supabase";
}

function serviceClient() {
  const settings = starterAuthSettings();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  let serviceKey = Boolean(key?.startsWith("sb_secret_"));
  if (key && !serviceKey) {
    try { serviceKey = z.object({ role: z.literal("service_role") }).safeParse(JSON.parse(Buffer.from(key.split(".")[1] ?? "", "base64url").toString())).success; }
    catch { /* Invalid configuration is reported without including the supplied key. */ }
  }
  if (settings.mode !== "supabase" || !key || !serviceKey) throw new WorkspaceDataError("The durable workspace service is not configured.", 503, "not_configured");
  return createClient(settings.config.url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}

/** Verified user identity is never accepted from JSON, query parameters, or headers. */
export async function workspaceService(request: Request, mutation = false) {
  if (!durableDataEnabled()) throw new WorkspaceDataError("Durable storage is disabled in this demo.", 503, "not_configured");
  const settings = starterAuthSettings();
  if (settings.mode !== "supabase") throw new WorkspaceDataError("Durable storage requires provider sign-in.", 503, "not_configured");
  if (mutation && !isSameOrigin(request, settings.origin)) throw new WorkspaceDataError("This request did not come from this application.", 403, "origin_rejected");
  const userClient = await starterServerClient(true);
  const access = await verifyAccess(userClient.auth, starterEligibility);
  if (access.status !== "allowed") throw new WorkspaceDataError(access.status === "denied" ? "This account cannot use this application." : "Sign in again to continue.", access.status === "unavailable" ? 503 : access.status === "denied" ? 403 : 401, "access_rejected");
  const client = serviceClient();
  const actor = access.identity.id;
  async function action(workspaceId: string | null, operation: string, payload: object = {}): Promise<unknown> {
    const { data, error } = await client.rpc("evenkit_data_action", { p_actor: actor, p_workspace: workspaceId, p_action: operation, p_payload: payload });
    if (error) {
      const status = /^PT(400|401|403|404|409|410)$/.test(error.code) ? Number(error.code.slice(2)) : 503;
      throw new WorkspaceDataError(status === 503 ? "The workspace service could not complete this request. Try again." : error.message, status, status === 410 ? "upload_closed" : status === 409 ? "conflict" : "access_rejected");
    }
    return data;
  }
  function store(workspaceId: string): UploadStore {
    const authorizedPaths = new Map<string, PreparedUpload>();
    async function metadata(id: string, operation: string) {
      const file = uploadSchema.parse(await action(workspaceId, operation, { uploadId: id }));
      if (file.workspace_id !== workspaceId || file.object_path !== `${workspaceId}/${file.owner_id}/${file.id}`) throw new WorkspaceDataError("The stored file path is invalid.", 503, "invalid_storage_path");
      authorizedPaths.set(file.object_path, file);
      return file;
    }
    function requirePath(path: string) {
      if (!authorizedPaths.has(path)) throw new WorkspaceDataError("This file operation is not authorized.", 403, "access_rejected");
    }
    return {
      context: (id, operation) => metadata(id, operation), finalize: id => metadata(id, "finalize"), cancel: id => metadata(id, "cancel"),
      async put(path, bytes, mime) {
        requirePath(path);
        const { error } = await client.storage.from(privateBucket).upload(path, bytes, { contentType: mime, upsert: false, cacheControl: "0" });
        if (error && isExistingObjectError(error)) return "exists";
        if (error) throw new WorkspaceDataError("The file transfer failed. Retry this upload.", 503, "storage_unavailable");
        return "created";
      },
      async read(path) {
        requirePath(path);
        const { data, error } = await client.storage.from(privateBucket).download(path);
        if (error || !data) throw new WorkspaceDataError("The file is not available yet. Retry the upload.", 503, "storage_unavailable");
        if (data.size > 5 * 1024 * 1024) throw new WorkspaceDataError("The stored file exceeds the allowed size.", 422, "file_mismatch");
        return new Uint8Array(await data.arrayBuffer());
      },
      async remove(path) {
        requirePath(path);
        const { error } = await client.storage.from(privateBucket).remove([path]);
        if (error) throw new WorkspaceDataError("File cleanup will be retried.", 503, "storage_unavailable");
      },
    };
  }
  async function cleanup(workspaceId: string) {
    const files = z.array(uploadSchema).parse(await action(workspaceId, "cleanup"));
    let removed = 0;
    for (const file of files) {
      if (file.owner_id !== actor || file.workspace_id !== workspaceId || file.object_path !== `${workspaceId}/${actor}/${file.id}` || file.state !== "cancelled") throw new WorkspaceDataError("Invalid cleanup scope.", 503, "invalid_storage_path");
      const { error } = await client.storage.from(privateBucket).remove([file.object_path]);
      if (!error) removed += 1;
    }
    return { checked: files.length, removed, pending: files.length - removed };
  }
  return { action, store, cleanup };
}

export function dataReply(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
export async function dataBoundary(handler: () => Promise<Response>) {
  try { return await handler(); }
  catch (error) {
    if (error instanceof WorkspaceDataError) return dataReply({ error: { code: error.code, message: error.message } }, error.status);
    if (error instanceof z.ZodError || error instanceof SyntaxError) return dataReply({ error: { code: "invalid_request", message: "Check the supplied workspace values." } }, 400);
    return dataReply({ error: { code: "unavailable", message: "The workspace service is unavailable. Try again." } }, 503);
  }
}
