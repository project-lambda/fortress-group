import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Sign in" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand text-lg font-semibold text-white">F</span>
          <div className="leading-tight">
            <p className="text-sm font-semibold">Fortress Group</p>
            <p className="text-[11px] uppercase tracking-wider text-muted">Back office</p>
          </div>
        </div>
        <div className="rounded-lg border border-line bg-white p-6 shadow-xs">
          <h1 className="mb-4 text-base font-semibold">Sign in</h1>
          <Suspense fallback={<LoginForm next="/admin" />}>
            <LoginFormWithParams searchParams={searchParams} />
          </Suspense>
        </div>
        <p className="mt-4 text-center text-[11px] text-muted">Access is limited to Fortress Group staff. Ask an owner for an account.</p>
      </div>
    </main>
  );
}

async function LoginFormWithParams({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/admin";
  const reason = typeof sp.reason === "string" ? sp.reason : undefined;
  return <LoginForm next={next} reason={reason} />;
}
