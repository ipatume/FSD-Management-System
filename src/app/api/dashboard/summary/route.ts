import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requireUser } from "@/server/auth-context";
import { reportService } from "@/server/services/report";

export async function GET(req: NextRequest) {
  return handle(async () => {
    await requireUser();
    const dateParam = req.nextUrl.searchParams.get("date");
    const date = dateParam ? new Date(dateParam) : new Date();
    return ok(await reportService.dashboardSummary(date));
  });
}
