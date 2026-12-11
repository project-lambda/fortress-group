import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import NewsForm from "@/components/admin/news/NewsForm";
import LoadError, { attempt } from "@/components/admin/people/LoadError";
import { Card, PageHeader } from "@/components/admin/ui";
import { SLUG_RE } from "@/lib/schemas";
import { readDoc } from "@/server/content";

export const metadata: Metadata = { title: "Edit news item" };

// No instant shell: the admin layout's AdminChrome reads usePathname() outside <Suspense>, which blocks the
// prerender of every dynamic admin route (CLIENT_HOOK_DYNAMIC). Remove once that read is wrapped in Suspense.
export const instant = false;

type Params = Promise<{ slug: string }>;

export default function Page({ params }: { params: Params }) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: { params: Params }) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) notFound();
  const r = await attempt(() => readDoc(`news/${slug}`));
  if (!r.ok) return <LoadError title="News" message={r.error} />;
  const doc = r.value;
  if (!doc) notFound();
  return <NewsForm key={doc.sha} item={doc.data} defaultDate={doc.data.date} />;
}

function Skeleton() {
  return (
    <>
      <PageHeader title={<span className="inline-block h-5 w-56 rounded bg-paper" />} />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Card title="Story">
          <div className="grid gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <span key={i} className="block h-8 rounded bg-paper" />
            ))}
          </div>
        </Card>
        <Card title="Publishing">
          <span className="block h-24 rounded bg-paper" />
        </Card>
      </div>
    </>
  );
}
