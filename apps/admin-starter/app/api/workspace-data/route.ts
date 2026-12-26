import { z } from "zod";
import { mutationSchema, readBoundedBody, recordSchema, snapshotSchema, uploadSchema, workspaceSchema } from "../../../lib/workspace-data/contracts";
import { dataBoundary, dataReply, workspaceService } from "../../../lib/workspace-data/server";
import { cancelUpload, finalizeUpload } from "../../../lib/workspace-data/storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET(request: Request) {
  return dataBoundary(async () => {
    const service = await workspaceService(request);
    const workspace = new URL(request.url).searchParams.get("workspace");
    return workspace ? dataReply(snapshotSchema.parse(await service.action(z.uuid().parse(workspace), "snapshot")))
      : dataReply(z.array(workspaceSchema).parse(await service.action(null, "workspaces")));
  });
}
export async function POST(request: Request) {
  return dataBoundary(async () => {
    const service = await workspaceService(request, true);
    const input = mutationSchema.parse(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await readBoundedBody(request, 65536))) as unknown);
    if (input.operation === "save") return dataReply(recordSchema.parse(await service.action(input.workspaceId, "save", input)));
    if (input.operation === "prepare") return dataReply(uploadSchema.parse(await service.action(input.workspaceId, "prepare", input)));
    if (input.operation === "cleanup") return dataReply(await service.cleanup(input.workspaceId));
    const store = service.store(input.workspaceId);
    return dataReply(input.operation === "finalize" ? await finalizeUpload(store, input.uploadId) : await cancelUpload(store, input.uploadId));
  });
}
