import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { attempt } from "@/components/admin/pages/attempt";
import { LoadError } from "@/components/admin/pages/EditorFrame";
import { FormSkeleton } from "@/components/admin/pages/fields";
import PageEditor from "@/components/admin/pages/PageEditor";
import { PAGE_META, isPageSlug } from "@/components/admin/pages/registry";
import { PageHeader } from "@/components/admin/ui";
import { PAGE_SLUGS } from "@/lib/schemas";
import { requireUser } from "@/server/auth";
import { readDoc } from "@/server/content";

type Params = Promise<{ page: string }>;

// The eight editorial pages are known at build time; /admin/pages/concerns and /concern-pages have their own routes.
export function generateStaticParams() {
  return PAGE_SLUGS.map((page) => ({ page }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { page } = await params;
  return { title: isPageSlug(page) ? PAGE_META[page].title : "Page" };
}

// The fallback reads no params, so it is part of the static shell; the editor streams in behind it.
export default function Page({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title={<span className="inline-block h-5 w-40 rounded bg-paper align-middle" aria-label="Loading" />} breadcrumbs={[{ label: "Pages", href: "/admin/pages" }, { label: "…" }]} />
          <FormSkeleton cards={2} />
        </>
      }
    >
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: { params: Params }) {
  const { page } = await params;
  if (!isPageSlug(page)) notFound();
  await requireUser();
  const title = PAGE_META[page].title;
  const r = await attempt(async () => ({ doc: await readDoc(`pages/${page}`), values: page === "mission" ? await readDoc("values") : null }));
  if (!r.ok) return <LoadError title={title} message={r.error} />;
  const { doc, values } = r.value;
  if (!doc) return <LoadError title={title} message={`content/pages/${page}.json does not exist on the content branch.`} />;
  if (page === "mission" && !values) return <LoadError title={title} message="content/values.json does not exist on the content branch." />;
  return <PageEditor page={page} initial={doc.data} sha={doc.sha} values={values ? { data: values.data, sha: values.sha } : undefined} />;
}
