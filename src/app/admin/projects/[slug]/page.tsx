import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import EditorSkeleton from "@/components/admin/projects/EditorSkeleton";
import LoadError, { attempt } from "@/components/admin/projects/LoadError";
import ProjectEditor from "@/components/admin/projects/ProjectEditor";
import { STATUS_LABEL } from "@/lib/data";
import { SLUG_RE } from "@/lib/schemas";
import { readDoc } from "@/server/content";

export const metadata: Metadata = { title: "Edit project" };
// The admin shell (AdminChrome) reads usePathname() outside Suspense; on a dynamic segment that blocks prerendering,
// so this route is allowed to block (the editor is request-time data anyway). Drop this once the shell streams its nav.
export const instant = false;

type Params = Promise<{ slug: string }>;

export default function Page({ params }: { params: Params }) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <Loader params={params} />
    </Suspense>
  );
}

// Reads the project and the area names at request time, so it streams in behind Suspense.
async function Loader({ params }: { params: Params }) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) notFound();
  const r = await attempt(Promise.all([readDoc(`projects/${slug}`), readDoc("areas")]));
  if (!r.ok) return <LoadError what={`project ${slug}`} error={r.error} />;
  const [doc, areas] = r.value;
  if (!doc) notFound();
  return <ProjectEditor key={slug} mode="edit" initial={doc.data} sha={doc.sha} areas={areas?.data.map((a) => a.name) ?? []} statusLabels={STATUS_LABEL} />;
}
