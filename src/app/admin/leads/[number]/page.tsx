import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ErrorNotice from "@/components/admin/dashboard/ErrorNotice";
import LeadDetailView from "@/components/admin/leads/LeadDetailView";
import { settle } from "@/components/admin/dashboard/settle";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/server/auth";
import { getLead } from "@/server/leads";

export const metadata: Metadata = { title: "Lead" };
// The admin shell (AdminChrome in the root layout) reads usePathname(); for a dynamic segment that is URL data, so the
// instant-navigation validation flags this route. Opting out keeps the dev overlay quiet; the page streams as before.
export const instant = false;

type Params = Promise<{ number: string }>;

export default function Page({ params }: { params: Params }) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Lead params={params} />
    </Suspense>
  );
}

async function Lead({ params }: { params: Params }) {
  await requireUser();
  const { number } = await params;
  const n = Number.parseInt(number, 10);
  if (!Number.isInteger(n) || n <= 0) notFound();
  const r = await settle(getLead(n));
  if (!r.ok) {
    return (
      <>
        <PageHeader title={`Lead #${n}`} breadcrumbs={[{ label: "Leads", href: "/admin/leads" }, { label: `#${n}` }]} />
        <ErrorNotice title="Could not load this lead" error={r.error} />
      </>
    );
  }
  if (!r.value) notFound();
  return <LeadDetailView initial={r.value} />;
}

function Skeleton() {
  return (
    <>
      <PageHeader title="Lead" breadcrumbs={[{ label: "Leads", href: "/admin/leads" }, { label: "…" }]} />
      <Card padded={false}>
        <div className="h-64 animate-pulse bg-paper/60" aria-busy />
      </Card>
    </>
  );
}
