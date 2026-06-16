// JWT helpers (access + refresh) using jose — edge-runtime compatible.
import { SignJWT, jwtVerify, type JWTPayload } from "jose";

const enc = new TextEncoder();

function accessSecret(): Uint8Array {
  return enc.encode(process.env.JWT_ACCESS_SECRET || "change-me-access-secret");
}
function refreshSecret(): Uint8Array {
  return enc.encode(process.env.JWT_REFRESH_SECRET || "change-me-refresh-secret");
}

export interface AuthClaims extends JWTPayload {
  sub: string; // user id
  email: string;
  roles: string[];
  perms: string[];
}

export interface AccessTokenInput {
  sub: string;
  email: string;
  roles: string[];
  perms: string[];
}

export async function signAccessToken(claims: AccessTokenInput): Promise<string> {
  return new SignJWT({ email: claims.email, roles: claims.roles, perms: claims.perms })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_ACCESS_TTL || "15m")
    .sign(accessSecret());
}

export async function signRefreshToken(sub: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_REFRESH_TTL || "7d")
    .sign(refreshSecret());
}

export async function verifyAccessToken(token: string): Promise<AuthClaims> {
  const { payload } = await jwtVerify(token, accessSecret());
  return payload as AuthClaims;
}

export async function verifyRefreshToken(token: string): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, refreshSecret());
  return payload;
}
