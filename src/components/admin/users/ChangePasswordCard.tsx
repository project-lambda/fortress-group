"use client";
import { KeyRound } from "lucide-react";
import { useState, useTransition } from "react";
import { changeMyPassword } from "@/server/actions/users";
import { Button, Card, Field, Input, useToast } from "@/components/admin/ui";
import { MIN_PASSWORD } from "./password";

/** Any role: current password, then the new one twice. */
export default function ChangePasswordCard() {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ current: "", next: "", again: "" });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.next.length < MIN_PASSWORD) return setError(`Use at least ${MIN_PASSWORD} characters`);
    if (form.next !== form.again) return setError("The two new passwords do not match");
    start(async () => {
      const r = await changeMyPassword({ current: form.current, next: form.next });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setForm({ current: "", next: "", again: "" });
      toast.success("Your password was changed. Use it the next time you sign in.");
    });
  }

  return (
    <Card title="Change my password" description={`At least ${MIN_PASSWORD} characters. You stay signed in on this device.`}>
      <form onSubmit={submit} className="grid gap-3">
        {error && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        )}
        <Field label="Current password" htmlFor="pw-current" required>
          <Input id="pw-current" type="password" autoComplete="current-password" value={form.current} onChange={set("current")} required disabled={pending} />
        </Field>
        <Field label="New password" htmlFor="pw-next" required>
          <Input id="pw-next" type="password" autoComplete="new-password" value={form.next} onChange={set("next")} required minLength={MIN_PASSWORD} disabled={pending} />
        </Field>
        <Field label="New password again" htmlFor="pw-again" required>
          <Input id="pw-again" type="password" autoComplete="new-password" value={form.again} onChange={set("again")} required minLength={MIN_PASSWORD} disabled={pending} />
        </Field>
        <div className="flex justify-end">
          <Button type="submit" variant="primary" icon={<KeyRound size={14} />} loading={pending}>
            Change password
          </Button>
        </div>
      </form>
    </Card>
  );
}
