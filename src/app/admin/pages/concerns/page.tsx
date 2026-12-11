import type { Metadata } from "next";
import { Suspense } from "react";
import { attempt } from "@/components/admin/pages/attempt";
import ConcernsEditor from "@/components/admin/pages/ConcernsEditor";
import { LoadError } from "@/components/admin/pages/EditorFrame";
import { FormSkeleton } from "@/components/admin/pages/fields";
import { PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/server/auth";
import { readDoc } from "@/server/content";

export const metadata: Metadata = { title: "Concerns logo strip" };

export default function Page() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Concerns logo strip" description="The sister-concern logos shown under Awards on the home page, in this order." breadcrumbs={[{ label: "Pages", href: "/admin/pages" }, { label: "Concerns logo strip" }]} />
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
  const r = await attempt(() => readDoc("concerns"));
  if (!r.ok) return <LoadError title="Concerns logo strip" message={r.error} />;
  if (!r.value) return <LoadError title="Concerns logo strip" message="content/concerns.json does not exist on the content branch." />;
  return <ConcernsEditor initial={r.value.data} sha={r.value.sha} />;
}
