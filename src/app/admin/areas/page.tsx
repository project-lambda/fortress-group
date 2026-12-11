import type { Metadata } from "next";
import { Suspense } from "react";
import AreasEditor from "@/components/admin/areas/AreasEditor";
import LoadError, { attempt } from "@/components/admin/people/LoadError";
import { Card, PageHeader } from "@/components/admin/ui";
import { readCollection, readDoc } from "@/server/content";

export const metadata: Metadata = { title: "Areas" };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Loader />
    </Suspense>
  );
}

async function Loader() {
  const r = await attempt(() => Promise.all([readDoc("areas"), readCollection("projects")]));
  if (!r.ok) return <LoadError title="Areas" message={r.error} />;
  const [doc, projects] = r.value;
  const refs = projects.map((p) => ({ slug: p.data.slug, name: p.data.name, area: p.data.area }));
  return <AreasEditor key={doc?.sha ?? "none"} areas={doc?.data ?? []} sha={doc?.sha ?? null} projects={refs} />;
}

function Skeleton() {
  return (
    <>
      <PageHeader title="Areas" description="Neighbourhoods on the home page, in this order. The project count is derived." />
      <div className="grid gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i}>
            <span className="block h-20 rounded bg-paper" />
          </Card>
        ))}
      </div>
    </>
  );
}
