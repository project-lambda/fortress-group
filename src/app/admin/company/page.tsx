import type { Metadata } from "next";
import { Suspense } from "react";
import CompanyForm from "@/components/admin/company/CompanyForm";
import { attempt } from "@/components/admin/pages/attempt";
import { LoadError } from "@/components/admin/pages/EditorFrame";
import { FormSkeleton } from "@/components/admin/pages/fields";
import { PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/server/auth";
import { readDoc } from "@/server/content";

export const metadata: Metadata = { title: "Company" };

// The document is read from GitHub at request time, so it streams in behind Suspense; the header is the static shell.
export default function Page() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Company" description="Name, contact details, socials, sister concerns and the film." />
          <FormSkeleton cards={4} />
        </>
      }
    >
      <Loader />
    </Suspense>
  );
}

async function Loader() {
  await requireUser();
  const r = await attempt(() => readDoc("company"));
  if (!r.ok) return <LoadError title="Company" message={r.error} />;
  if (!r.value) return <LoadError title="Company" message="content/company.json does not exist on the content branch." />;
  return <CompanyForm initial={r.value.data} sha={r.value.sha} />;
}
