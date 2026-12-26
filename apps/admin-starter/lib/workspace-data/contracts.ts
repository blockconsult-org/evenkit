import { z } from "zod";

export const uploadLimit = 5 * 1024 * 1024;
export const uploadTypes = ["image/png", "image/jpeg", "application/pdf"] as const;
export const workspaceSchema = z.object({ id: z.uuid(), name: z.string().min(1).max(120) });
export const recordSchema = z.object({
  id: z.uuid(), workspace_id: z.uuid(), name: z.string().min(1).max(160), notes: z.string().max(10000),
  status: z.enum(["draft", "active"]), revision: z.number().int().positive(), updated_at: z.string(),
});
export const uploadSchema = z.object({
  id: z.uuid(), workspace_id: z.uuid(), owner_id: z.uuid(), object_path: z.string().min(1),
  file_name: z.string().min(1).max(180), mime_type: z.enum(uploadTypes), size_bytes: z.number().int().positive().max(uploadLimit),
  sha256: z.string().regex(/^[a-f0-9]{64}$/), state: z.enum(["prepared", "ready", "cancelled"]),
  expires_at: z.string(), created_at: z.string(),
});
export const snapshotSchema = z.object({ workspace: workspaceSchema, records: z.array(recordSchema), files: z.array(uploadSchema) });
export const fileMetadataSchema = z.object({
  fileName: z.string().min(1).max(180).refine(value => !/[/\\]/.test(value) && Array.from(value).every(character => character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127), "Use a filename without control characters or path separators."),
  mimeType: z.enum(uploadTypes), sizeBytes: z.number().int().positive().max(uploadLimit), sha256: z.string().regex(/^[a-f0-9]{64}$/),
}).strict().superRefine((file, context) => {
  const extension = file.fileName.split(".").pop()?.toLowerCase();
  const expected = file.mimeType === "image/png" ? ["png"] : file.mimeType === "image/jpeg" ? ["jpg", "jpeg"] : ["pdf"];
  if (!extension || !expected.includes(extension)) context.addIssue({ code: "custom", path: ["fileName"], message: "The filename extension must match its file type." });
});
export const mutationSchema = z.discriminatedUnion("operation", [
  z.object({ operation: z.literal("save"), workspaceId: z.uuid(), requestId: z.uuid(), recordId: z.uuid(), expectedRevision: z.number().int().nonnegative(), name: z.string().trim().min(1).max(160), notes: z.string().max(10000), status: z.enum(["draft", "active"]) }).strict(),
  z.object({ operation: z.literal("prepare"), workspaceId: z.uuid(), uploadId: z.uuid(), file: fileMetadataSchema }).strict(),
  z.object({ operation: z.literal("finalize"), workspaceId: z.uuid(), uploadId: z.uuid() }).strict(),
  z.object({ operation: z.literal("cancel"), workspaceId: z.uuid(), uploadId: z.uuid() }).strict(),
  z.object({ operation: z.literal("cleanup"), workspaceId: z.uuid() }).strict(),
]);
export type Workspace = z.infer<typeof workspaceSchema>;
export type DurableRecord = z.infer<typeof recordSchema>;
export type PreparedUpload = z.infer<typeof uploadSchema>;
export type WorkspaceSnapshot = z.infer<typeof snapshotSchema>;
export type FileMetadata = z.infer<typeof fileMetadataSchema>;
export type DataMutation = z.infer<typeof mutationSchema>;

export class WorkspaceDataError extends Error {
  constructor(message: string, readonly status = 400, readonly code = "invalid_request") { super(message); this.name = "WorkspaceDataError"; }
}

/** The cap applies even when Content-Length is absent or dishonest. */
export async function readBoundedBody(request: Request, limit: number): Promise<Uint8Array> {
  const reader = request.body?.getReader();
  if (!reader) throw new WorkspaceDataError("The request body is missing.");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) { await reader.cancel(); throw new WorkspaceDataError("The request is too large.", 413, "too_large"); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}
