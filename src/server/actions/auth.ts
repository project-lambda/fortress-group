"use server";
import { redirect } from "next/navigation";
import { createSession, destroySession, verifyLogin } from "@/server/auth";

export type LoginState = { error: string | null; email?: string };

/** Only in-app destinations are honoured, so ?next= cannot send a user off-site. */
function safeNext(value: unknown): string {
  return typeof value === "string" && /^\/admin(\/|\?|$)/.test(value) && !value.startsWith("/admin/login") ? value : "/admin";
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const result = await verifyLogin(email, String(formData.get("password") ?? ""));
  if (!result.ok) return { error: result.error, email };
  await createSession(result.user);
  redirect(safeNext(formData.get("next")));
}

export async function signOut(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}
