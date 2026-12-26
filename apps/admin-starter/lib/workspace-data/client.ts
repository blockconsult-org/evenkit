"use client";

import { z } from "zod";
import type { UploadTransport } from "@evenkit/ui";
import { WorkspaceDataError, fileMetadataSchema, uploadSchema, type DataMutation } from "./contracts";

export async function dataRequest(path: string, options: RequestInit = {}): Promise<unknown> {
  const response = await fetch(path, { ...options, credentials: "same-origin", cache: "no-store" });
  const value: unknown = await response.json();
  if (!response.ok) {
    const error = z.object({ error: z.object({ code: z.string(), message: z.string() }) }).safeParse(value);
    throw new WorkspaceDataError(error.success ? error.data.error.message : "The workspace request failed. Try again.", response.status, error.success ? error.data.error.code : "unavailable");
  }
  return value;
}
export function mutateData(input: DataMutation, signal?: AbortSignal, keepalive = false) {
  return dataRequest("/api/workspace-data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input), ...(signal ? { signal } : {}), keepalive });
}
export function downloadPath(workspaceId: string, id: string) {
  return `/api/workspace-data/uploads/${encodeURIComponent(id)}?workspace=${encodeURIComponent(workspaceId)}`;
}

/** Retains one upload identity across retry; cancellation starts a new identity next time. */
export function workspaceUpload(workspaceId: string, onComplete: () => void): UploadTransport {
  const identities = new WeakMap<File, string>();
  return async (file, context) => {
    let id = identities.get(file);
    if (!id) { id = crypto.randomUUID(); identities.set(file, id); }
    const uploadId = id;
    try {
      context.signal.throwIfAborted();
      const bytes = await file.arrayBuffer();
      context.signal.throwIfAborted();
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      const sha256 = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
      const metadata = fileMetadataSchema.parse({ fileName: file.name, mimeType: file.type, sizeBytes: file.size, sha256 });
      context.onProgress(5);
      const prepared = uploadSchema.parse(await mutateData({ operation: "prepare", workspaceId, uploadId, file: metadata }, context.signal));
      context.signal.throwIfAborted();
      if (prepared.state !== "ready") {
        context.onProgress(10);
        await dataRequest(downloadPath(workspaceId, uploadId), { method: "PUT", body: file, headers: { "Content-Type": file.type }, signal: context.signal });
        context.onProgress(80);
        await mutateData({ operation: "finalize", workspaceId, uploadId }, context.signal);
      }
      context.signal.throwIfAborted();
      context.onProgress(100);
      onComplete();
      return { downloadHref: downloadPath(workspaceId, uploadId) };
    } catch (error) {
      if (context.signal.aborted) {
        identities.delete(file);
        // A separate request can tombstone an upload after the transfer was aborted.
        void mutateData({ operation: "cancel", workspaceId, uploadId }, undefined, true).catch(() => undefined);
      } else if (error instanceof WorkspaceDataError && error.code === "upload_closed") identities.delete(file);
      if (error instanceof z.ZodError) throw new Error("Choose a PNG, JPEG, or PDF file up to 5 MB with a matching filename extension.", { cause: error });
      throw error;
    }
  };
}
