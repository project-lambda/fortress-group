import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { Suspense } from "react";
import ErrorNotice from "@/components/admin/dashboard/ErrorNotice";
import { settle } from "@/components/admin/dashboard/settle";
import ChangePasswordCard from "@/components/admin/users/ChangePasswordCard";
import UsersManager from "@/components/admin/users/UsersManager";
import { Card, PageHeader } from "@/components/admin/ui";
import { getUsers, requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Users" };

const DESCRIPTION = "Who can sign in to the back office. Owners manage accounts; everyone can change their own password.";

export default function Page() {
  return (
    <>
      <PageHeader title="Users" description={DESCRIPTION} />
      <Suspense fallback={<Skeleton />}>
        <Users />
      </Suspense>
    </>
  );
}

// requireUser() for the page itself: an editor gets a notice and the password card, not an error.
// The owner-only server actions use requireUser("owner").
async function Users() {
  const me = await requireUser();
  if (me.role !== "owner") {
    return (
      <div className="grid gap-5 lg:grid-cols-3 [&>*]:min-w-0">
        <Card className="lg:col-span-2">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-amber-50 text-amber-700">
              <ShieldAlert size={14} />
            </span>
            <div>
              <p className="text-[13px] font-semibold">Only an owner can manage accounts</p>
              <p className="mt-0.5 text-xs text-muted">You are signed in as an editor. Ask an owner to add, remove or reset an account. You can still change your own password here.</p>
            </div>
          </div>
        </Card>
        <ChangePasswordCard />
      </div>
    );
  }
  const r = await settle(getUsers({ fresh: true }));
  if (!r.ok) return <ErrorNotice title="Could not load users.json" error={r.error} />;
  // never hand the password hashes to the client
  const safe = r.value.users.map(({ id, email, name, role, createdAt }) => ({ id, email, name, role, createdAt }));
  return (
    <div className="grid gap-5 lg:grid-cols-3 [&>*]:min-w-0">
      <div className="lg:col-span-2">
        <UsersManager users={safe} me={me} />
      </div>
      <ChangePasswordCard />
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-3 [&>*]:min-w-0">
      <Card className="lg:col-span-2" padded={false}>
        <div className="h-48 animate-pulse bg-paper/60" aria-busy />
      </Card>
      <Card>
        <div className="h-48 animate-pulse rounded bg-paper/60" />
      </Card>
    </div>
  );
}
