import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requirePermission } from "@/server/auth-context";
import { PERMISSIONS } from "@/server/constants";
import { createRoleSchema } from "@/lib/validations";
import { roleService } from "@/server/services/admin";

export async function GET() {
  return handle(async () => {
    await requirePermission(PERMISSIONS.ADMIN_MANAGE);
    return ok(await roleService.list());
  });
}

export async function POST(req: NextRequest) {
  return handle(async () => {
    await requirePermission(PERMISSIONS.ADMIN_MANAGE);
    const body = createRoleSchema.parse(await req.json());
    return ok(await roleService.create(body), 201);
  });
}
