import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { DHAKA } from "@/components/admin/projects/constants";
import EditorSkeleton from "@/components/admin/projects/EditorSkeleton";
import LoadError, { attempt } from "@/components/admin/projects/LoadError";
import ProjectEditor from "@/components/admin/projects/ProjectEditor";
import { STATUS_LABEL } from "@/lib/data";
import type { Project } from "@/lib/schemas";
import { readCollection, readDoc } from "@/server/content";

export const metadata: Metadata = { title: "New project" };

export default function Page() {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <Loader />
    </Suspense>
  );
}

// Needs every project for the next id and order, and the area names for the Area select.
async function Loader() {
  await connection(); // the default date is today's, so this renders at request time
  const r = await attempt(Promise.all([readDoc("areas"), readCollection("projects")]));
  if (!r.ok) return <LoadError what="the data for a new project" error={r.error} />;
  const [areas, projects] = r.value;
  const initial: Project = {
    id: projects.reduce((m, p) => Math.max(m, p.data.id), 0) + 1,
    slug: "",
    title: "",
    name: "",
    size: null,
    area: null,
    status: "upcoming",
    image: null,
    gallery: [],
    description: [],
    date: new Date().toISOString().slice(0, 10),
    featured: false,
    lat: DHAKA[0],
    lng: DHAKA[1],
    geo: "approx",
    order: projects.reduce((m, p) => Math.max(m, p.data.order), 0) + 1,
  };
  return <ProjectEditor mode="new" initial={initial} sha={null} areas={areas?.data.map((a) => a.name) ?? []} statusLabels={STATUS_LABEL} />;
}
