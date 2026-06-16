import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requirePermission } from "@/server/auth-context";
import { PERMISSIONS } from "@/server/constants";
import { updateSystemSchema } from "@/lib/validations";
import { systemService } from "@/server/services/admin";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Params) {
  return handle(async () => {
    await requirePermission(PERMISSIONS.ADMIN_MANAGE);
    const { id } = await params;
    const body = updateSystemSchema.parse(await req.json());
    return ok(await systemService.update(id, body));
  });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  return handle(async () => {
    await requirePermission(PERMISSIONS.ADMIN_MANAGE);
    const { id } = await params;
    await systemService.remove(id);
    return ok({ deactivated: true });
  });
}
