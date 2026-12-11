import type { Metadata } from "next";
import { Suspense } from "react";
import ErrorNotice from "@/components/admin/dashboard/ErrorNotice";
import PublishPanel from "@/components/admin/publish/PublishPanel";
import { settle } from "@/components/admin/dashboard/settle";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/server/auth";
import { getPublishState } from "@/server/publish";

export const metadata: Metadata = { title: "Publish" };

const DESCRIPTION = "Saves land on the content branch and show on the preview within minutes. Publishing rebuilds the public site from them.";

export default function Page() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Publish />
    </Suspense>
  );
}

async function Publish() {
  await requireUser();
  const r = await settle(getPublishState());
  if (!r.ok) {
    return (
      <>
        <PageHeader title="Publish" description={DESCRIPTION} />
        <ErrorNotice title="Could not read the publish history" error={r.error} />
      </>
    );
  }
  return <PublishPanel initial={r.value} />;
}

function Skeleton() {
  return (
    <>
      <PageHeader title="Publish" description={DESCRIPTION} />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="h-40 animate-pulse rounded bg-paper/60" aria-busy />
        </Card>
        <Card>
          <div className="h-40 animate-pulse rounded bg-paper/60" />
        </Card>
      </div>
    </>
  );
}
