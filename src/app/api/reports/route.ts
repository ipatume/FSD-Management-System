import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requirePermission } from "@/server/auth-context";
import { PERMISSIONS } from "@/server/constants";
import { reportQuerySchema } from "@/lib/validations";
import { reportService } from "@/server/services/report";

export async function GET(req: NextRequest) {
  return handle(async () => {
    await requirePermission(PERMISSIONS.REPORT_VIEW);
    const params = Object.fromEntries(req.nextUrl.searchParams);
    const query = reportQuerySchema.parse(params);
    return ok(await reportService.summary(query));
  });
}
