import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requirePermission } from "@/server/auth-context";
import { PERMISSIONS } from "@/server/constants";
import { createSystemSchema } from "@/lib/validations";
import { systemService } from "@/server/services/admin";

export async function GET() {
  return handle(async () => {
    await requirePermission(PERMISSIONS.ADMIN_MANAGE);
    return ok(await systemService.list(false));
  });
}

export async function POST(req: NextRequest) {
  return handle(async () => {
    await requirePermission(PERMISSIONS.ADMIN_MANAGE);
    const body = createSystemSchema.parse(await req.json());
    return ok(await systemService.create(body), 201);
  });
}
