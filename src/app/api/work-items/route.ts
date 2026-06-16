import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requirePermission } from "@/server/auth-context";
import { PERMISSIONS } from "@/server/constants";
import { createWorkItemSchema, listWorkItemsQuerySchema } from "@/lib/validations";
import { workItemService } from "@/server/services/work-item";

export async function GET(req: NextRequest) {
  return handle(async () => {
    await requirePermission(PERMISSIONS.WORK_ITEM_VIEW);
    const params = Object.fromEntries(req.nextUrl.searchParams);
    const query = listWorkItemsQuerySchema.parse(params);
    const result = await workItemService.list(query);
    return ok(result);
  });
}

export async function POST(req: NextRequest) {
  return handle(async () => {
    const user = await requirePermission(PERMISSIONS.WORK_ITEM_CREATE);
    const body = createWorkItemSchema.parse(await req.json());
    const item = await workItemService.create(body, user.id);
    return ok(item, 201);
  });
}
