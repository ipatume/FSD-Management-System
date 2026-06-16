import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requirePermission } from "@/server/auth-context";
import { PERMISSIONS } from "@/server/constants";
import { updateUserSchema } from "@/lib/validations";
import { userService } from "@/server/services/admin";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Params) {
  return handle(async () => {
    await requirePermission(PERMISSIONS.ADMIN_MANAGE);
    const { id } = await params;
    const body = updateUserSchema.parse(await req.json());
    return ok(await userService.update(id, body));
  });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  return handle(async () => {
    await requirePermission(PERMISSIONS.ADMIN_MANAGE);
    const { id } = await params;
    await userService.softDelete(id);
    return ok({ deleted: true });
  });
}
