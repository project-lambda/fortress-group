import type { Metadata } from "next";
import { Suspense } from "react";
import { attempt } from "@/components/admin/pages/attempt";
import { LoadError } from "@/components/admin/pages/EditorFrame";
import { FormSkeleton } from "@/components/admin/pages/fields";
import SettingsForm from "@/components/admin/settings/SettingsForm";
import { PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/server/auth";
import { readDoc } from "@/server/content";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Settings" description="SEO, theme, splash, announcement bar, stats and hero copy." />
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
  const r = await attempt(() => readDoc("settings"));
  if (!r.ok) return <LoadError title="Settings" message={r.error} />;
  if (!r.value) return <LoadError title="Settings" message="content/settings.json does not exist on the content branch." />;
  return <SettingsForm initial={r.value.data} sha={r.value.sha} />;
}
