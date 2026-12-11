import type { Metadata } from "next";
import { Suspense } from "react";
import AwardsEditor from "@/components/admin/awards/AwardsEditor";
import LoadError, { attempt } from "@/components/admin/people/LoadError";
import { Card, PageHeader } from "@/components/admin/ui";
import { readDoc } from "@/server/content";

export const metadata: Metadata = { title: "Awards" };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Loader />
    </Suspense>
  );
}

async function Loader() {
  const r = await attempt(() => readDoc("awards"));
  if (!r.ok) return <LoadError title="Awards" message={r.error} />;
  const doc = r.value;
  return <AwardsEditor key={doc?.sha ?? "none"} awards={doc?.data ?? []} sha={doc?.sha ?? null} />;
}

function Skeleton() {
  return (
    <>
      <PageHeader title="Awards" description="Logos and certifications on the home page and /about/awards, in this order." />
      <div className="grid gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <span className="block h-24 rounded bg-paper" />
          </Card>
        ))}
      </div>
    </>
  );
}
