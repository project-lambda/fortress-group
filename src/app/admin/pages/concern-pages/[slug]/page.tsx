import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { attempt } from "@/components/admin/pages/attempt";
import ConcernPageEditor from "@/components/admin/pages/ConcernPageEditor";
import { LoadError } from "@/components/admin/pages/EditorFrame";
import { FormSkeleton } from "@/components/admin/pages/fields";
import { blankConcernPage } from "@/components/admin/pages/registry";
import { PageHeader } from "@/components/admin/ui";
import { SLUG_RE } from "@/lib/schemas";
import { requireUser } from "@/server/auth";
import { readCollection, readDoc } from "@/server/content";

type Params = Promise<{ slug: string }>;

export const metadata: Metadata = { title: "Concern page" };

// The slug is runtime data and the admin chrome (foundation) reads the pathname for the active nav item outside a
// Suspense boundary, so this route cannot have an instant static shell; let it block instead of flagging it in dev.
export const instant = false;

export default function Page({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Concern page" breadcrumbs={[{ label: "Pages", href: "/admin/pages" }, { label: "Concern pages", href: "/admin/pages/concern-pages" }, { label: "…" }]} />
          <FormSkeleton cards={2} />
        </>
      }
    >
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: { params: Params }) {
  const { slug } = await params;
  if (slug !== "new" && !SLUG_RE.test(slug)) notFound();
  await requireUser();
  if (slug === "new") {
    const r = await attempt(() => readCollection("concern-pages"));
    if (!r.ok) return <LoadError title="New concern page" message={r.error} />;
    const nextOrder = r.value.reduce((m, d) => Math.max(m, d.data.order), 0) + 1;
    return <ConcernPageEditor mode="create" initial={blankConcernPage(nextOrder)} sha="" />;
  }
  const r = await attempt(() => readDoc(`concern-pages/${slug}`));
  if (!r.ok) return <LoadError title="Concern page" message={r.error} />;
  if (!r.value) notFound();
  return <ConcernPageEditor mode="edit" initial={r.value.data} sha={r.value.sha} />;
}
