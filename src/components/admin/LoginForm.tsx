"use client";
import { useActionState } from "react";
import { login, type LoginState } from "@/server/actions/auth";
import { Button, Field, Input } from "./ui";

export default function LoginForm({ next, reason }: { next: string; reason?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { error: null });
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      {reason === "removed" && <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">Your account was removed, so you were signed out.</p>}
      {state.error && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {state.error}
        </p>
      )}
      <Field label="E-mail" htmlFor="email" required>
        <Input id="email" name="email" type="email" autoComplete="username" required autoFocus placeholder="you@fortressgroup.com.bd" defaultValue={state.email ?? ""} />
      </Field>
      <Field label="Password" htmlFor="password" required>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Button type="submit" variant="primary" loading={pending} className="mt-1 h-9">
        Sign in
      </Button>
    </form>
  );
}
