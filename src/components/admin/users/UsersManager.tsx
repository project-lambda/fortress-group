"use client";
import { Copy, KeyRound, Plus, RefreshCw, Trash2, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { USER_ROLES, type SessionUser, type UserRole } from "@/lib/schemas/user";
import { addUser, removeUser, resetUserPassword } from "@/server/actions/users";
import TimeAgo from "@/components/admin/activity/TimeAgo";
import { Button, Card, Confirm, Dialog, Field, Input, Select, StatusBadge, Table, useToast } from "@/components/admin/ui";
import { MIN_PASSWORD, generatePassword } from "./password";

const ROLE_OPTIONS = USER_ROLES.map((r) => ({ value: r, label: r === "owner" ? "Owner (manages users)" : "Editor (edits content)" }));
const ROLE_TONE = { owner: "brand", editor: "neutral" } as const;

/** Owner-only: the accounts table with add, reset password and remove. */
export default function UsersManager({ users: initial, me }: { users: SessionUser[]; me: SessionUser }) {
  const router = useRouter();
  const toast = useToast();
  const [users, setUsers] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [resetting, setResetting] = useState<SessionUser | null>(null);
  const [removing, setRemoving] = useState<SessionUser | null>(null);
  const owners = users.filter((u) => u.role === "owner").length;

  return (
    <>
      <Card
        title="Accounts"
        description={`${users.length} account${users.length === 1 ? "" : "s"}, ${owners} owner${owners === 1 ? "" : "s"}. Stored in users.json of the private back-office repo.`}
        padded={false}
        actions={
          <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={() => setAdding(true)}>
            Add user
          </Button>
        }
      >
        <Table<SessionUser>
          rows={users}
          rowKey={(u) => u.id}
          columns={[
            {
              key: "name",
              header: "Account",
              cell: (u) => (
                <div className="min-w-0">
                  <p className="font-medium">
                    {u.name}
                    {u.id === me.id && <span className="ml-1.5 text-[11px] text-muted">(you)</span>}
                  </p>
                  <p className="break-words text-xs text-muted">{u.email}</p>
                </div>
              ),
            },
            { key: "role", header: "Role", cell: (u) => <StatusBadge status={u.role} tone={ROLE_TONE[u.role]} /> },
            { key: "created", header: "Created", hideOnMobile: true, cell: (u) => <TimeAgo iso={u.createdAt} className="whitespace-nowrap text-muted" /> },
            {
              key: "actions",
              header: "",
              align: "right",
              cell: (u) => {
                const lastOwner = u.role === "owner" && owners <= 1;
                const self = u.id === me.id;
                return (
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="ghost" icon={<KeyRound size={14} />} onClick={() => setResetting(u)} title="Set a new password" aria-label={`Reset the password of ${u.name}`}>
                      <span className="hidden xl:inline">Reset password</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-700 hover:bg-red-50"
                      icon={<Trash2 size={14} />}
                      disabled={self || lastOwner}
                      title={self ? "You cannot remove your own account" : lastOwner ? "The last owner cannot be removed" : "Remove this account"}
                      aria-label={`Remove ${u.name}`}
                      onClick={() => setRemoving(u)}
                    >
                      <span className="hidden xl:inline">Remove</span>
                    </Button>
                  </div>
                );
              },
            },
          ]}
        />
      </Card>

      <AddUserDialog
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={(u) => {
          setUsers((xs) => [...xs, u]);
          router.refresh();
        }}
      />

      <ResetPasswordDialog
        user={resetting}
        onClose={() => setResetting(null)}
        onDone={() => router.refresh()}
      />

      <Confirm
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        danger
        confirmLabel="Remove"
        title={`Remove ${removing?.name ?? "this account"}?`}
        onConfirm={async () => {
          if (!removing) return;
          const r = await removeUser(removing.id);
          if (!r.ok) {
            toast.error(r.error);
            throw new Error(r.error);
          }
          setUsers((xs) => xs.filter((u) => u.id !== removing.id));
          toast.success(`${r.removed} can no longer sign in`);
          router.refresh();
        }}
      >
        {removing && (
          <p>
            <span className="font-medium">{removing.email}</span> is signed out everywhere and cannot sign in again. Content they saved stays. This cannot be undone, but the account can be added again.
          </p>
        )}
      </Confirm>
    </>
  );
}

// ---------------------------------------------------------------------------

type Mode = "typed" | "generated";

function PasswordFields({ mode, setMode, value, setValue, again, setAgain, disabled }: { mode: Mode; setMode: (m: Mode) => void; value: string; setValue: (v: string) => void; again: string; setAgain: (v: string) => void; disabled?: boolean }) {
  const toast = useToast();
  const generate = () => {
    setValue(generatePassword());
    setAgain("");
    setMode("generated");
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Password copied");
    } catch {
      toast.error("Could not copy; select it and copy by hand");
    }
  };
  if (mode === "generated") {
    return (
      <Field label="Password" hint="Shown once. Pass it on securely; it cannot be read back later, only reset.">
        <div className="flex gap-2">
          <Input readOnly value={value} className="font-mono" onFocus={(e) => e.currentTarget.select()} />
          <Button icon={<Copy size={14} />} onClick={copy} title="Copy">
            Copy
          </Button>
          <Button icon={<RefreshCw size={14} />} onClick={generate} title="Generate another" aria-label="Generate another" />
        </div>
        <button
          type="button"
          className="mt-1.5 text-xs text-brand hover:underline"
          onClick={() => {
            setValue("");
            setAgain("");
            setMode("typed");
          }}
        >
          Type a password instead
        </button>
      </Field>
    );
  }
  return (
    <>
      <Field label="Password" htmlFor="u-password" required hint={`At least ${MIN_PASSWORD} characters`}>
        <div className="flex gap-2">
          <Input id="u-password" type="password" autoComplete="new-password" value={value} onChange={(e) => setValue(e.target.value)} minLength={MIN_PASSWORD} disabled={disabled} />
          <Button onClick={generate} disabled={disabled} icon={<RefreshCw size={14} />}>
            Generate
          </Button>
        </div>
      </Field>
      <Field label="Password again" htmlFor="u-password-again" required>
        <Input id="u-password-again" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} minLength={MIN_PASSWORD} disabled={disabled} />
      </Field>
    </>
  );
}

function validatePassword(mode: Mode, value: string, again: string): string | null {
  if (value.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters`;
  if (mode === "typed" && value !== again) return "The two passwords do not match";
  return null;
}

function AddUserDialog({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: (u: SessionUser) => void }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("editor");
  const [mode, setMode] = useState<Mode>("typed");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");

  const reset = () => {
    setName("");
    setEmail("");
    setRole("editor");
    setMode("typed");
    setPassword("");
    setAgain("");
    setError(null);
  };
  const close = () => {
    if (pending) return;
    reset();
    onClose();
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const pw = validatePassword(mode, password, again);
    if (pw) return setError(pw);
    start(async () => {
      const r = await addUser({ name, email, role, password });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      toast.success(`${r.user.name} can now sign in${mode === "generated" ? "; give them the generated password" : ""}`);
      onAdded(r.user);
      reset();
      onClose();
    });
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Add a user"
      description="They sign in at /admin/login with this e-mail and password."
      footer={
        <>
          <Button onClick={close} disabled={pending}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="add-user-form" loading={pending} icon={<UserPlus size={14} />}>
            Add user
          </Button>
        </>
      }
    >
      <form id="add-user-form" onSubmit={submit} className="grid gap-3">
        {error && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        )}
        <Field label="Name" htmlFor="u-name" required>
          <Input id="u-name" value={name} onChange={(e) => setName(e.target.value)} required autoFocus disabled={pending} placeholder="Full name" />
        </Field>
        <Field label="E-mail" htmlFor="u-email" required>
          <Input id="u-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={pending} placeholder="name@fortressgroup.com.bd" autoComplete="off" />
        </Field>
        <Field label="Role" htmlFor="u-role" required hint="Owners can also manage users and reset passwords.">
          <Select id="u-role" value={role} onChange={(e) => setRole(e.target.value as UserRole)} options={ROLE_OPTIONS} disabled={pending} />
        </Field>
        <PasswordFields mode={mode} setMode={setMode} value={password} setValue={setPassword} again={again} setAgain={setAgain} disabled={pending} />
      </form>
    </Dialog>
  );
}

function ResetPasswordDialog({ user, onClose, onDone }: { user: SessionUser | null; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("typed");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [done, setDone] = useState(false);

  const reset = () => {
    setMode("typed");
    setPassword("");
    setAgain("");
    setError(null);
    setDone(false);
  };
  const close = () => {
    if (pending) return;
    reset();
    onClose();
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError(null);
    const pw = validatePassword(mode, password, again);
    if (pw) return setError(pw);
    start(async () => {
      const r = await resetUserPassword(user.id, password);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      toast.success(`Password of ${r.email} was reset`);
      onDone();
      if (mode === "generated") setDone(true); // keep the dialog open so the owner can copy the password
      else {
        reset();
        onClose();
      }
    });
  }

  return (
    <Dialog
      open={Boolean(user)}
      onClose={close}
      title={`Reset the password of ${user?.name ?? ""}`}
      description={done ? "Done. Copy the password below before closing; it will not be shown again." : "Their current password stops working immediately. Any session they have stays signed in until it expires."}
      footer={
        done ? (
          <Button variant="primary" onClick={close}>
            Close
          </Button>
        ) : (
          <>
            <Button onClick={close} disabled={pending}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="reset-password-form" loading={pending} icon={<KeyRound size={14} />}>
              Set password
            </Button>
          </>
        )
      }
    >
      <form id="reset-password-form" onSubmit={submit} className="grid gap-3">
        {error && (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        )}
        {done ? (
          <Field label="New password">
            <Input readOnly value={password} className="font-mono" onFocus={(e) => e.currentTarget.select()} />
          </Field>
        ) : (
          <PasswordFields mode={mode} setMode={setMode} value={password} setValue={setPassword} again={again} setAgain={setAgain} disabled={pending} />
        )}
      </form>
    </Dialog>
  );
}
