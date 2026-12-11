import type { Metadata } from "next";
import { Suspense } from "react";
import ErrorNotice from "@/components/admin/dashboard/ErrorNotice";
import LeadsList from "@/components/admin/leads/LeadsList";
import { settle } from "@/components/admin/dashboard/settle";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/server/auth";
import { BACKOFFICE_REPO } from "@/server/github";
import { isLeadFilter, listLeads, type LeadFilter } from "@/server/leads";

export const metadata: Metadata = { title: "Leads" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

// The session and the query string are request data, so everything that reads them streams in behind Suspense.
export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<LeadsSkeleton />}>
      <Leads searchParams={searchParams} />
    </Suspense>
  );
}

async function Leads({ searchParams }: { searchParams: SearchParams }) {
  await requireUser();
  const sp = await searchParams;
  const status: LeadFilter = isLeadFilter(str(sp.status)) ? (str(sp.status) as LeadFilter) : "new";
  const q = str(sp.q).slice(0, 200);
  const page = Math.max(1, Number.parseInt(str(sp.page), 10) || 1);
  const r = await settle(listLeads({ status, q, page }));
  if (!r.ok) {
    return (
      <>
        <PageHeader title="Leads" description="Enquiries from the website forms." />
        <ErrorNotice title="Could not load the leads" error={r.error} />
      </>
    );
  }
  return <LeadsList data={r.value} status={status} q={q} repoUrl={`https://github.com/${BACKOFFICE_REPO}/issues`} />;
}

function LeadsSkeleton() {
  return (
    <>
      <PageHeader title="Leads" description="Enquiries from the website forms." />
      <Card padded={false}>
        <div className="h-64 animate-pulse bg-paper/60" aria-busy />
      </Card>
    </>
  );
}
