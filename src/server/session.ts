// Session token helpers shared by src/proxy.ts and src/server/auth.ts: jose only, no GitHub, no bcrypt.
import { SignJWT, jwtVerify } from "jose";
import type { SessionUser } from "@/lib/schemas/user.ts";

export const SESSION_COOKIE = "fg_admin";
export const SESSION_MAX_AGE = 7 * 24 * 60 * 60; // seconds

export function sessionSecret(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set to at least 32 random characters (openssl rand -base64 32)");
  return new TextEncoder().encode(s);
}

export async function signSession(user: SessionUser): Promise<string> {
  return new SignJWT({ email: user.email, name: user.name, role: user.role, createdAt: user.createdAt })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(sessionSecret());
}

/** Returns the user carried by a valid, unexpired token; null for anything else. */
export async function verifySession(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, sessionSecret(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.email !== "string") return null;
    return {
      id: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : payload.email,
      role: payload.role === "owner" ? "owner" : "editor",
      createdAt: typeof payload.createdAt === "string" ? payload.createdAt : "",
    };
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE,
};
