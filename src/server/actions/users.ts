"use server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { USER_ROLES, type SessionUser, type User } from "@/lib/schemas/user";
import { authorOf, getUsers, hashPassword, requireUser, updateUsers, verifyLogin } from "@/server/auth";

// Back-office accounts live in users.json of the private repo. Every write re-reads the file (fresh) and writes it
// back with its sha, so two owners editing at once cannot overwrite each other silently.

export type ActionResult<T> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });

const MIN_PASSWORD = 10;
const passwordSchema = z.string().min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters`).max(200, "That password is too long");

const addUserSchema = z.object({
  name: z.string().trim().min(2, "Enter the person's name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid e-mail address").max(160),
  role: z.enum(USER_ROLES),
  password: passwordSchema,
});

const changePasswordSchema = z.object({
  current: z.string().min(1, "Enter your current password"),
  next: passwordSchema,
});

const publicUser = (u: User): SessionUser => ({ id: u.id, email: u.email, name: u.name, role: u.role, createdAt: u.createdAt });
const firstIssue = (e: z.ZodError) => e.issues[0]?.message ?? "Invalid input";

// requireUser() stays outside the try blocks: its redirect to /admin/login must propagate, not become an error result.
// requireUser("owner") throws for an editor; the owner-only screen never shows these buttons to one.

/** Owner: add an account. The password is the one typed (or generated) in the dialog and is never stored in clear. */
export async function addUser(input: unknown): Promise<ActionResult<{ user: SessionUser }>> {
  const me = await requireUser("owner");
  const parsed = addUserSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  try {
    const { users, sha } = await getUsers({ fresh: true });
    if (users.some((u) => u.email.toLowerCase() === parsed.data.email)) return { ok: false, error: `${parsed.data.email} already has an account` };
    const user: User = {
      id: randomUUID(),
      email: parsed.data.email,
      name: parsed.data.name,
      passwordHash: await hashPassword(parsed.data.password),
      role: parsed.data.role,
      createdAt: new Date().toISOString(),
    };
    await updateUsers([...users, user], authorOf(me), sha, `Add back-office user ${user.email} (${user.role})`);
    return { ok: true, user: publicUser(user) };
  } catch (e) {
    return fail(e);
  }
}

/** Owner: remove an account. Never your own, never the last owner. */
export async function removeUser(id: string): Promise<ActionResult<{ removed: string }>> {
  const me = await requireUser("owner");
  if (typeof id !== "string" || !id) return { ok: false, error: "Invalid user" };
  if (id === me.id) return { ok: false, error: "You cannot remove your own account. Ask another owner to do it." };
  try {
    const { users, sha } = await getUsers({ fresh: true });
    const target = users.find((u) => u.id === id);
    if (!target) return { ok: false, error: "That account no longer exists" };
    if (target.role === "owner" && users.filter((u) => u.role === "owner").length <= 1) return { ok: false, error: "At least one owner must remain" };
    await updateUsers(users.filter((u) => u.id !== id), authorOf(me), sha, `Remove back-office user ${target.email}`);
    return { ok: true, removed: target.email };
  } catch (e) {
    return fail(e);
  }
}

/** Owner: set a new password for an account (yours included). The person is told the new password out of band. */
export async function resetUserPassword(id: string, password: unknown): Promise<ActionResult<{ email: string }>> {
  const me = await requireUser("owner");
  if (typeof id !== "string" || !id) return { ok: false, error: "Invalid user" };
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  try {
    const { users, sha } = await getUsers({ fresh: true });
    const target = users.find((u) => u.id === id);
    if (!target) return { ok: false, error: "That account no longer exists" };
    const passwordHash = await hashPassword(parsed.data);
    await updateUsers(
      users.map((u) => (u.id === id ? { ...u, passwordHash } : u)),
      authorOf(me),
      sha,
      `Reset the password of ${target.email}`,
    );
    return { ok: true, email: target.email };
  } catch (e) {
    return fail(e);
  }
}

/** Any role: change your own password after proving the current one. */
export async function changeMyPassword(input: unknown): Promise<ActionResult<{ changed: true }>> {
  const me = await requireUser();
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  if (parsed.data.current === parsed.data.next) return { ok: false, error: "Choose a password different from the current one" };
  try {
    const check = await verifyLogin(me.email, parsed.data.current);
    if (!check.ok) return { ok: false, error: check.error === "Wrong e-mail or password" ? "The current password is wrong" : check.error };
    const { users, sha } = await getUsers({ fresh: true });
    if (!users.some((u) => u.id === me.id)) return { ok: false, error: "Your account no longer exists" };
    const passwordHash = await hashPassword(parsed.data.next);
    await updateUsers(
      users.map((u) => (u.id === me.id ? { ...u, passwordHash } : u)),
      authorOf(me),
      sha,
      `Change the password of ${me.email}`,
    );
    return { ok: true, changed: true };
  } catch (e) {
    return fail(e);
  }
}
