import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { loginSchema, usersSchema, type SessionUser, type User, type UserRole } from "@/lib/schemas";
import { BACKOFFICE_REPO, getFile, putFile, type Author } from "./github";
import { SESSION_COOKIE, sessionCookieOptions, signSession, verifySession } from "./session";

export { SESSION_COOKIE } from "./session";
export type { SessionUser, User };

const USERS_PATH = "users.json";
const USERS_TTL_MS = 30_000;
const BCRYPT_ROUNDS = 12;

// ---------------------------------------------------------------------------
// Users (users.json in the private back-office repo, cached 30 s per server instance)

let usersCache: { at: number; users: User[]; sha: string } | null = null;

export async function getUsers(opts: { fresh?: boolean } = {}): Promise<{ users: User[]; sha: string }> {
  if (!opts.fresh && usersCache && Date.now() - usersCache.at < USERS_TTL_MS) return { users: usersCache.users, sha: usersCache.sha };
  const f = await getFile(USERS_PATH, { repo: BACKOFFICE_REPO, branch: "main" });
  if (!f) throw new Error(`${USERS_PATH} is missing from ${BACKOFFICE_REPO}. Run \`npm run bootstrap:backoffice\`.`);
  const parsed = usersSchema.safeParse(JSON.parse(f.content));
  if (!parsed.success) throw new Error(`${USERS_PATH} in ${BACKOFFICE_REPO} is invalid: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  usersCache = { at: Date.now(), users: parsed.data, sha: f.sha };
  return { users: parsed.data, sha: f.sha };
}

/** Write users.json back (add, remove, reset password). `sha` is the one getUsers returned. */
export async function updateUsers(users: User[], author: Author, sha: string, message = "Update back-office users"): Promise<{ sha: string }> {
  const parsed = usersSchema.parse(users);
  const emails = new Set<string>();
  for (const u of parsed) {
    const e = u.email.toLowerCase();
    if (emails.has(e)) throw new Error(`Duplicate user ${u.email}`);
    emails.add(e);
  }
  if (!parsed.some((u) => u.role === "owner")) throw new Error("At least one owner must remain");
  const r = await putFile(USERS_PATH, JSON.stringify(parsed, null, 2) + "\n", message, author, { repo: BACKOFFICE_REPO, branch: "main", sha });
  usersCache = { at: Date.now(), users: parsed, sha: r.sha };
  return { sha: r.sha };
}

export async function hashPassword(password: string): Promise<string> {
  if (password.length < 8) throw new Error("Use at least 8 characters");
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export const toSessionUser = (u: User): SessionUser => ({ id: u.id, email: u.email, name: u.name, role: u.role, createdAt: u.createdAt });

// ---------------------------------------------------------------------------
// Login with an in-memory throttle: 5 failures per e-mail+IP in 15 minutes locks that pair for 15 minutes

const THROTTLE_MAX = 5;
const THROTTLE_WINDOW_MS = 15 * 60_000;
const failures = new Map<string, { count: number; first: number; lockedUntil: number }>();

function throttleKey(email: string, ip: string) {
  return `${email.toLowerCase()}|${ip}`;
}
function throttled(key: string): number {
  const f = failures.get(key);
  if (!f) return 0;
  if (f.lockedUntil > Date.now()) return Math.ceil((f.lockedUntil - Date.now()) / 60_000);
  if (Date.now() - f.first > THROTTLE_WINDOW_MS) failures.delete(key);
  return 0;
}
function recordFailure(key: string) {
  const now = Date.now();
  const f = failures.get(key);
  if (!f || now - f.first > THROTTLE_WINDOW_MS) {
    failures.set(key, { count: 1, first: now, lockedUntil: 0 });
    return;
  }
  f.count += 1;
  if (f.count >= THROTTLE_MAX) f.lockedUntil = now + THROTTLE_WINDOW_MS;
}

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

export type LoginResult = { ok: true; user: SessionUser } | { ok: false; error: string };

/** Checks e-mail + password against users.json. Never says which of the two was wrong. */
export async function verifyLogin(email: string, password: string): Promise<LoginResult> {
  const input = loginSchema.safeParse({ email, password });
  if (!input.success) return { ok: false, error: input.error.issues[0]?.message ?? "Enter your e-mail and password" };
  const key = throttleKey(input.data.email, await clientIp());
  const minutes = throttled(key);
  if (minutes) return { ok: false, error: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` };

  const { users } = await getUsers();
  const user = users.find((u) => u.email.toLowerCase() === input.data.email);
  // compare against a dummy hash when the user is unknown so timing does not reveal valid e-mails
  const ok = await bcrypt.compare(input.data.password, user?.passwordHash ?? "$2a$12$CwTycUXWue0Thq9StjUM0uJ8hG0bGZ4Y8m6j1mZQp0W0r2u5JvK7a");
  if (!user || !ok) {
    recordFailure(key);
    return { ok: false, error: "Wrong e-mail or password" };
  }
  failures.delete(key);
  return { ok: true, user: toSessionUser(user) };
}

// ---------------------------------------------------------------------------
// Session cookie (jose HS256, 7 days)

export async function createSession(user: SessionUser): Promise<void> {
  const token = await signSession(user);
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions);
}

export async function destroySession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in user from the cookie, or null. Verifies the JWT only; no GitHub call. */
export async function getSession(): Promise<SessionUser | null> {
  return verifySession((await cookies()).get(SESSION_COOKIE)?.value);
}

/**
 * For pages and server actions: the signed-in user, confirmed to still exist in users.json (cached 30 s).
 * Redirects to /admin/login when there is no session; throws when `role` is "owner" and the user is an editor.
 */
export async function requireUser(role?: UserRole): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  const { users } = await getUsers();
  const current = users.find((u) => u.id === session.id);
  if (!current) {
    await destroySession().catch(() => {});
    redirect("/admin/login?reason=removed");
  }
  if (role === "owner" && current.role !== "owner") throw new Error("Only an owner can do this");
  return toSessionUser(current);
}

/** Commit author for content writes by the signed-in user. */
export const authorOf = (u: SessionUser): Author => ({ name: u.name, email: u.email });
