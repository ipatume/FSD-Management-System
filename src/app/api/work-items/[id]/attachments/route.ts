import { type NextRequest } from "next/server";
import { z } from "zod";
import { handle, ok } from "@/lib/api";
import { requirePermission } from "@/server/auth-context";
import { PERMISSIONS } from "@/server/constants";
import { workItemService } from "@/server/services/work-item";

const schema = z.object({
  fileName: z.string().min(1),
  fileUrl: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.number().int().nonnegative(),
});

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  return handle(async () => {
    await requirePermission(PERMISSIONS.WORK_ITEM_UPDATE);
    const { id } = await params;
    const body = schema.parse(await req.json());
    return ok(await workItemService.addAttachment(id, body), 201);
  });
}
