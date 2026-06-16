import { NextResponse, type NextRequest } from "next/server";
import { verifyAccessToken } from "@/lib/auth";

// Guard all /api routes except the public auth endpoints. On success, forward the
// verified identity to downstream handlers via x-auth-* request headers.
const PUBLIC_PATHS = ["/api/auth/login", "/api/auth/refresh"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (!pathname.startsWith("/api")) return NextResponse.next();
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) return NextResponse.next();

  const auth = req.headers.get("authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) {
    return NextResponse.json(
      { success: false, data: null, error: { code: "UNAUTHORIZED", message: "Missing token" } },
      { status: 401 },
    );
  }

  try {
    const claims = await verifyAccessToken(token);
    const reqHeaders = new Headers(req.headers);
    reqHeaders.set("x-auth-user-id", claims.sub);
    reqHeaders.set("x-auth-email", claims.email);
    reqHeaders.set("x-auth-roles", (claims.roles || []).join(","));
    reqHeaders.set("x-auth-perms", (claims.perms || []).join(","));
    return NextResponse.next({ request: { headers: reqHeaders } });
  } catch {
    return NextResponse.json(
      { success: false, data: null, error: { code: "UNAUTHORIZED", message: "Invalid token" } },
      { status: 401 },
    );
  }
}

export const config = {
  matcher: ["/api/:path*"],
};
