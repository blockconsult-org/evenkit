import { createHash, randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { fileMetadataSchema, readBoundedBody, WorkspaceDataError, type PreparedUpload } from "./contracts";
import { cancelUpload, downloadUpload, finalizeUpload, isExistingObjectError, transferUpload, validateUploadBytes, type UploadStore } from "./storage";

const bytes = new TextEncoder().encode("%PDF-1.7\nfixture\n%%EOF");
const sha256 = createHash("sha256").update(bytes).digest("hex");
function fixture() {
  const workspace = randomUUID(), owner = randomUUID(), id = randomUUID();
  const file: PreparedUpload = { id, workspace_id: workspace, owner_id: owner, object_path: `${workspace}/${owner}/${id}`, file_name: "sample.pdf", mime_type: "application/pdf", size_bytes: bytes.length, sha256, state: "prepared", expires_at: "2026-11-19T13:00:00Z", created_at: "2026-11-19T12:00:00Z" };
  const store: UploadStore = {
    context: vi.fn(async () => file), finalize: vi.fn(async () => ({ ...file, state: "ready" as const })), cancel: vi.fn(async () => ({ ...file, state: "cancelled" as const })),
    put: vi.fn(async () => "created" as const), read: vi.fn(async () => bytes), remove: vi.fn(async () => undefined),
  };
  return { file, store };
}

describe("durable workspace upload boundary", () => {
  it("rejects extension, MIME, path, and size mismatches before preparation", () => {
    const metadata = { fileName: "sample.pdf", mimeType: "application/pdf", sizeBytes: bytes.length, sha256 };
    expect(fileMetadataSchema.safeParse(metadata).success).toBe(true);
    for (const change of [{ fileName: "sample.html" }, { fileName: "../sample.pdf" }, { fileName: "bad\n.pdf" }, { mimeType: "text/html" }, { sizeBytes: 5242881 }]) expect(fileMetadataSchema.safeParse({ ...metadata, ...change }).success).toBe(false);
  });
  it("caps streamed bodies independently of an absent or dishonest content length", async () => {
    for (const headers of [{}, { "content-length": "1" }]) {
      const cancel = vi.fn();
      const stream = new ReadableStream<Uint8Array>({ start(controller) { controller.enqueue(new Uint8Array(3)); controller.enqueue(new Uint8Array(3)); }, cancel });
      const init: RequestInit & { duplex: "half" } = { method: "POST", body: stream, duplex: "half", headers };
      await expect(readBoundedBody(new Request("https://example.test/upload", init), 5)).rejects.toMatchObject({ status: 413 });
      expect(cancel).toHaveBeenCalledOnce();
    }
  });
  it("rejects forged content and changed bytes even when metadata is valid", () => {
    const { file } = fixture();
    expect(() => validateUploadBytes(file, bytes)).not.toThrow();
    const forged = bytes.slice(); forged[0] = 60;
    expect(() => validateUploadBytes({ ...file, sha256: createHash("sha256").update(forged).digest("hex") }, forged)).toThrow(/contents do not match/);
    const changed = bytes.slice(); changed[10] = 0;
    expect(() => validateUploadBytes(file, changed)).toThrow(/contents changed/);
  });
  it("denies upload and download before touching storage when authorization fails", async () => {
    const { file, store } = fixture();
    vi.mocked(store.context).mockRejectedValue(new WorkspaceDataError("Forbidden", 403));
    await expect(transferUpload(store, file.id, bytes)).rejects.toMatchObject({ status: 403 });
    await expect(downloadUpload(store, file.id)).rejects.toMatchObject({ status: 403 });
    expect(store.put).not.toHaveBeenCalled(); expect(store.read).not.toHaveBeenCalled();
  });
  it("recognizes installed and legacy provider duplicate error shapes", () => {
    for (const error of [{ code: "ResourceAlreadyExists", status: 409 }, { statusCode: "KeyAlreadyExists", status: 409 }, { code: "already_exists" }, { statusCode: "409" }, { status: 400, message: "Asset Already Exists" }]) expect(isExistingObjectError(error)).toBe(true);
    expect(isExistingObjectError({ status: 403, message: "Forbidden" })).toBe(false);
    expect(isExistingObjectError({ status: 503, message: "Unavailable" })).toBe(false);
  });
  it("verifies an existing immutable object before treating a retry as transferred", async () => {
    const { file, store } = fixture();
    vi.mocked(store.put).mockResolvedValue("exists");
    await expect(transferUpload(store, file.id, bytes)).resolves.toEqual(file);
    expect(store.read).toHaveBeenCalledWith(file.object_path);
    vi.mocked(store.read).mockResolvedValue(new Uint8Array(bytes.length));
    await expect(transferUpload(store, file.id, bytes)).rejects.toMatchObject({ status: 422 });
  });
  it("removes a late object when cancellation wins during transfer", async () => {
    const { file, store } = fixture();
    vi.mocked(store.context).mockResolvedValueOnce(file).mockRejectedValue(new WorkspaceDataError("Cancelled", 410, "upload_closed"));
    await expect(transferUpload(store, file.id, bytes)).rejects.toMatchObject({ code: "upload_closed" });
    expect(store.remove).toHaveBeenCalledWith(file.object_path);
  });
  it("retains an object when a post-write authorization service check is unavailable", async () => {
    const { file, store } = fixture();
    vi.mocked(store.context).mockResolvedValueOnce(file).mockRejectedValue(new WorkspaceDataError("Unavailable", 503));
    await expect(transferUpload(store, file.id, bytes)).rejects.toMatchObject({ status: 503 });
    expect(store.remove).not.toHaveBeenCalled();
  });
  it("does not resurrect a cancelled upload during finalization", async () => {
    const { file, store } = fixture();
    vi.mocked(store.finalize).mockRejectedValue(new WorkspaceDataError("Cancelled", 410, "upload_closed"));
    await expect(finalizeUpload(store, file.id)).rejects.toMatchObject({ code: "upload_closed" });
    expect(store.remove).toHaveBeenCalledWith(file.object_path);
  });
  it("keeps cancellation effective when object removal needs a later cleanup retry", async () => {
    const { file, store } = fixture();
    vi.mocked(store.remove).mockRejectedValue(new Error("Unavailable"));
    await expect(cancelUpload(store, file.id)).resolves.toEqual({ cancelled: true, cleanupPending: true });
    expect(store.cancel).toHaveBeenCalledBefore(vi.mocked(store.remove));
  });
  it("does not rewrite an already finalized upload on retry", async () => {
    const { file, store } = fixture();
    vi.mocked(store.context).mockResolvedValue({ ...file, state: "ready" });
    await transferUpload(store, file.id, bytes);
    await finalizeUpload(store, file.id);
    expect(store.put).not.toHaveBeenCalled(); expect(store.finalize).not.toHaveBeenCalled();
  });
});
