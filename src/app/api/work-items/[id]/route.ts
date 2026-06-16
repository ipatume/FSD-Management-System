import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requirePermission } from "@/server/auth-context";
import { PERMISSIONS } from "@/server/constants";
import { updateWorkItemSchema } from "@/lib/validations";
import { workItemService } from "@/server/services/work-item";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  return handle(async () => {
    await requirePermission(PERMISSIONS.WORK_ITEM_VIEW);
    const { id } = await params;
    return ok(await workItemService.getById(id));
  });
}

export async function PUT(req: NextRequest, { params }: Params) {
  return handle(async () => {
    await requirePermission(PERMISSIONS.WORK_ITEM_UPDATE);
    const { id } = await params;
    const body = updateWorkItemSchema.parse(await req.json());
    return ok(await workItemService.update(id, body));
  });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  return handle(async () => {
    await requirePermission(PERMISSIONS.WORK_ITEM_DELETE);
    const { id } = await params;
    await workItemService.softDelete(id);
    return ok({ deleted: true });
  });
}
