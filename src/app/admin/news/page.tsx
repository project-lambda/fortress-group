import type { Metadata } from "next";
import { Suspense } from "react";
import NewsList from "@/components/admin/news/NewsList";
import LoadError, { attempt } from "@/components/admin/people/LoadError";
import { Card, PageHeader } from "@/components/admin/ui";
import { readCollection } from "@/server/content";

export const metadata: Metadata = { title: "News" };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Loader />
    </Suspense>
  );
}

async function Loader() {
  const r = await attempt(() => readCollection("news"));
  if (!r.ok) return <LoadError title="News" message={r.error} />;
  return <NewsList items={r.value.map((d) => d.data)} />;
}

function Skeleton() {
  return (
    <>
      <PageHeader title="News" description="News & events on /news, newest first. Only published items reach the site." />
      <div className="mb-4 h-9 border-b border-line" />
      <Card padded={false}>
        <ul className="divide-y divide-line">
          {Array.from({ length: 3 }).map((_, i) => (
            <li key={i} className="flex items-center gap-3 px-3 py-2">
              <span className="h-10 w-14 rounded bg-paper" />
              <span className="h-3 w-56 rounded bg-paper" />
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
