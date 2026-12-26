import { createHash } from "node:crypto";
import { WorkspaceDataError, uploadLimit, type PreparedUpload } from "./contracts";

export const privateBucket = "evenkit-workspace-files";
/** Storage has returned both symbolic codes and numeric statusCode values. */
export function isExistingObjectError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const codes = ["code" in error ? error.code : null, "statusCode" in error ? error.statusCode : null];
  if (codes.some(code => code === "ResourceAlreadyExists" || code === "KeyAlreadyExists" || code === "already_exists")) return true;
  const status = "status" in error ? error.status : null;
  if (status === 409 || codes.includes("409")) return true;
  return (status === 400 || codes.includes("400")) && "message" in error && typeof error.message === "string" && /(?:asset|resource) already exists/i.test(error.message);
}
export interface UploadStore {
  /** Each metadata operation rechecks the actor's current membership. */
  context: (id: string, operation: "upload" | "download") => Promise<PreparedUpload>;
  finalize: (id: string) => Promise<PreparedUpload>;
  cancel: (id: string) => Promise<PreparedUpload>;
  put: (path: string, bytes: Uint8Array, mime: string) => Promise<"created" | "exists">;
  read: (path: string) => Promise<Uint8Array>;
  remove: (path: string) => Promise<void>;
}

export function validateUploadBytes(file: PreparedUpload, bytes: Uint8Array) {
  if (bytes.byteLength !== file.size_bytes || bytes.byteLength > uploadLimit) throw new WorkspaceDataError("The file size changed. Select the file again.", 422, "file_mismatch");
  const signature = file.mime_type === "image/png" ? [137, 80, 78, 71, 13, 10, 26, 10]
    : file.mime_type === "image/jpeg" ? [255, 216, 255] : [37, 80, 68, 70, 45];
  if (!signature.every((byte, index) => bytes[index] === byte)) throw new WorkspaceDataError("The file contents do not match its type.", 422, "file_mismatch");
  if (createHash("sha256").update(bytes).digest("hex") !== file.sha256) throw new WorkspaceDataError("The file contents changed. Select the file again.", 422, "file_mismatch");
}

export async function transferUpload(store: UploadStore, id: string, bytes: Uint8Array): Promise<PreparedUpload> {
  const file = await store.context(id, "upload");
  validateUploadBytes(file, bytes);
  if (file.state === "ready") return file;
  const result = await store.put(file.object_path, bytes, file.mime_type);
  if (result === "exists") validateUploadBytes(file, await store.read(file.object_path));
  try {
    // Cancellation can win while Storage is writing. Never resurrect its metadata.
    return await store.context(id, "upload");
  } catch (error) {
    // A timed-out authorization check is not evidence that a valid object should be deleted.
    if (error instanceof WorkspaceDataError && error.code === "upload_closed") await store.remove(file.object_path).catch(() => undefined);
    throw error;
  }
}

export async function finalizeUpload(store: UploadStore, id: string): Promise<PreparedUpload> {
  const file = await store.context(id, "upload");
  if (file.state === "ready") return file;
  validateUploadBytes(file, await store.read(file.object_path));
  try { return await store.finalize(id); }
  catch (error) {
    if (error instanceof WorkspaceDataError && error.code === "upload_closed") await store.remove(file.object_path).catch(() => undefined);
    throw error;
  }
}

export async function cancelUpload(store: UploadStore, id: string): Promise<{ cancelled: true; cleanupPending: boolean }> {
  const file = await store.cancel(id);
  try { await store.remove(file.object_path); return { cancelled: true, cleanupPending: false }; }
  catch { return { cancelled: true, cleanupPending: true }; }
}

export async function downloadUpload(store: UploadStore, id: string) {
  const file = await store.context(id, "download");
  const bytes = await store.read(file.object_path);
  validateUploadBytes(file, bytes);
  return { file, bytes };
}
