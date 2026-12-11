import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Suspense } from "react";
import LoadError, { attempt } from "@/components/admin/projects/LoadError";
import ProjectsTable from "@/components/admin/projects/ProjectsTable";
import { Button, Card, PageHeader } from "@/components/admin/ui";
import { STATUS_LABEL } from "@/lib/data";
import { readCollection } from "@/server/content";

export const metadata: Metadata = { title: "Projects" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Projects"
        description="Every project of the portfolio. Search, filter by status, toggle featured inline, or reorder the whole list."
        actions={
          <Button href="/admin/projects/new" variant="primary" icon={<Plus size={14} />}>
            New project
          </Button>
        }
      />
      <Suspense fallback={<Card className="h-80 animate-pulse" padded={false}><span className="sr-only">Loading projects…</span></Card>}>
        <Loader />
      </Suspense>
    </>
  );
}

// Reads the content branch at request time (one tree call + one file per project), so it streams in behind Suspense.
async function Loader() {
  const r = await attempt(readCollection("projects"));
  if (!r.ok) return <LoadError what="the projects" error={r.error} />;
  return <ProjectsTable projects={r.value.map((d) => d.data)} statusLabels={STATUS_LABEL} />;
}
