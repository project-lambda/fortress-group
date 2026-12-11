import type { Metadata } from "next";
import { Suspense } from "react";
import ActivityLog from "@/components/admin/activity/ActivityLog";
import ErrorNotice from "@/components/admin/dashboard/ErrorNotice";
import { settle } from "@/components/admin/dashboard/settle";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/server/auth";
import { CONTENT_BRANCH, CONTENT_REPO } from "@/server/github";
import { listActivity } from "@/server/publish";

export const metadata: Metadata = { title: "Activity" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
const DESCRIPTION = `Every commit on ${CONTENT_BRANCH} of ${CONTENT_REPO}: back-office saves (content:) and code changes.`;

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Activity searchParams={searchParams} />
    </Suspense>
  );
}

async function Activity({ searchParams }: { searchParams: SearchParams }) {
  await requireUser();
  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(str(sp.page), 10) || 1);
  const contentOnly = str(sp.filter) === "content";
  const r = await settle(listActivity({ page, perPage: 30 }));
  if (!r.ok) {
    return (
      <>
        <PageHeader title="Activity" description={DESCRIPTION} />
        <ErrorNotice title="Could not load the commit log" error={r.error} />
      </>
    );
  }
  return <ActivityLog commits={r.value.commits} page={page} hasMore={r.value.hasMore} contentOnly={contentOnly} branch={CONTENT_BRANCH} repo={CONTENT_REPO} />;
}

function Skeleton() {
  return (
    <>
      <PageHeader title="Activity" description={DESCRIPTION} />
      <Card padded={false}>
        <div className="h-64 animate-pulse bg-paper/60" aria-busy />
      </Card>
    </>
  );
}
