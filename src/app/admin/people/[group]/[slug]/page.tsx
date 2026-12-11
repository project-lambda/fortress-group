import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import PersonForm from "@/components/admin/people/PersonForm";
import LoadError, { attempt } from "@/components/admin/people/LoadError";
import { GROUP_LABEL, isPeopleGroup } from "@/components/admin/people/groups";
import { Card, PageHeader } from "@/components/admin/ui";
import { readDoc } from "@/server/content";

export const metadata: Metadata = { title: "Edit person" };

// No instant shell: the admin layout's AdminChrome reads usePathname() outside <Suspense>, which blocks the
// prerender of every dynamic admin route (CLIENT_HOOK_DYNAMIC). Remove once that read is wrapped in Suspense.
export const instant = false;

type Params = Promise<{ group: string; slug: string }>;

export default function Page({ params }: { params: Params }) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: { params: Params }) {
  const { group, slug } = await params;
  if (!isPeopleGroup(group)) notFound();
  const r = await attempt(() => readDoc(group));
  if (!r.ok) return <LoadError title={GROUP_LABEL[group]} message={r.error} />;
  const doc = r.value;
  const person = doc?.data.find((p) => p.slug === slug);
  if (!doc || !person) notFound();
  return <PersonForm key={doc.sha} group={group} person={person} />;
}

function Skeleton() {
  return (
    <>
      <PageHeader title={<span className="inline-block h-5 w-48 rounded bg-paper" />} />
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Card title="Details">
          <div className="grid gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <span key={i} className="block h-8 rounded bg-paper" />
            ))}
          </div>
        </Card>
        <Card title="Photo">
          <span className="block aspect-[3/4] rounded-md bg-paper" />
        </Card>
      </div>
    </>
  );
}
