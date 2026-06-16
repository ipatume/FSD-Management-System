import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { resetPasswordSchema } from "@/lib/validations";
import { authService } from "@/server/services/auth";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const body = resetPasswordSchema.parse(await req.json());
    await authService.resetPassword(body.token, body.newPassword);
    return ok({ message: "Password has been reset successfully." });
  });
}
