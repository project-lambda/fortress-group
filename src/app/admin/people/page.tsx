import type { Metadata } from "next";
import { Suspense } from "react";
import PeopleList from "@/components/admin/people/PeopleList";
import LoadError, { attempt } from "@/components/admin/people/LoadError";
import { GROUP_HINT, isPeopleGroup } from "@/components/admin/people/groups";
import { Card, PageHeader } from "@/components/admin/ui";
import { readDoc } from "@/server/content";

export const metadata: Metadata = { title: "People" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// The group comes from ?group= and the lists from GitHub, so both are read behind Suspense (cache components).
export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Loader searchParams={searchParams} />
    </Suspense>
  );
}

async function Loader({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const group = isPeopleGroup(sp.group) ? sp.group : "directors";
  const r = await attempt(() => Promise.all([readDoc("directors"), readDoc("experts")]));
  if (!r.ok) return <LoadError title="People" description={GROUP_HINT[group]} message={r.error} />;
  const [directors, experts] = r.value;
  const doc = group === "directors" ? directors : experts;
  // keyed by the blob sha: a refresh after a save remounts the list with the committed data
  return <PeopleList key={`${group}:${doc?.sha ?? "none"}`} group={group} people={doc?.data ?? []} counts={{ directors: directors?.data.length ?? 0, experts: experts?.data.length ?? 0 }} />;
}

function Skeleton() {
  return (
    <>
      <PageHeader title="People" description={GROUP_HINT.directors} />
      <div className="mb-4 h-9 border-b border-line" />
      <Card padded={false}>
        <ul className="divide-y divide-line">
          {Array.from({ length: 5 }).map((_, i) => (
            <li key={i} className="flex items-center gap-3 px-3 py-2">
              <span className="h-11 w-11 rounded-md bg-paper" />
              <span className="h-3 w-48 rounded bg-paper" />
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
