import type { Metadata } from "next";
import { Suspense } from "react";
import { attempt } from "@/components/admin/pages/attempt";
import ConcernPagesList from "@/components/admin/pages/ConcernPagesList";
import { LoadError } from "@/components/admin/pages/EditorFrame";
import { FormSkeleton } from "@/components/admin/pages/fields";
import { PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/server/auth";
import { readCollection } from "@/server/content";

export const metadata: Metadata = { title: "Concern pages" };

export default function Page() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Concern pages" description="One page per sister concern under /concerns. Click a row to edit." breadcrumbs={[{ label: "Pages", href: "/admin/pages" }, { label: "Concern pages" }]} />
          <FormSkeleton cards={1} />
        </>
      }
    >
      <Loader />
    </Suspense>
  );
}

async function Loader() {
  await requireUser();
  const r = await attempt(() => readCollection("concern-pages"));
  if (!r.ok) return <LoadError title="Concern pages" message={r.error} />;
  return <ConcernPagesList items={r.value.map((d) => d.data)} />;
}
