import { handle, ok } from "@/lib/api";
import { requireUser } from "@/server/auth-context";
import { systemService } from "@/server/services/admin";

// List active systems for the dropdown.
export async function GET() {
  return handle(async () => {
    await requireUser();
    const systems = await systemService.list(true);
    return ok(systems);
  });
}
