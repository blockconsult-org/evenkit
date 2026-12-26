import { z } from "zod";
import { readBoundedBody, uploadLimit } from "../../../../../lib/workspace-data/contracts";
import { dataBoundary, dataReply, workspaceService } from "../../../../../lib/workspace-data/server";
import { downloadUpload, transferUpload } from "../../../../../lib/workspace-data/storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;
type Context = { params: Promise<{ uploadId: string }> };
export async function PUT(request: Request, context: Context) {
  return dataBoundary(async () => {
    const service = await workspaceService(request, true);
    const id = z.uuid().parse((await context.params).uploadId);
    const workspace = z.uuid().parse(new URL(request.url).searchParams.get("workspace"));
    const store = service.store(workspace);
    // Reject unavailable contexts before consuming the transfer body.
    await store.context(id, "upload");
    return dataReply(await transferUpload(store, id, await readBoundedBody(request, uploadLimit)));
  });
}
export async function GET(request: Request, context: Context) {
  return dataBoundary(async () => {
    const service = await workspaceService(request);
    const id = z.uuid().parse((await context.params).uploadId);
    const workspace = z.uuid().parse(new URL(request.url).searchParams.get("workspace"));
    const { file, bytes } = await downloadUpload(service.store(workspace), id);
    return new Response(new Uint8Array(bytes), { headers: {
      "Content-Type": file.mime_type, "Content-Length": String(bytes.byteLength),
      "Content-Disposition": `attachment; filename="download"; filename*=UTF-8''${encodeURIComponent(file.file_name).replace(/['()*]/g, character => `%${character.charCodeAt(0).toString(16).toUpperCase()}`)}`,
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox",
    } });
  });
}
