import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import PersonForm from "@/components/admin/people/PersonForm";
import { isPeopleGroup } from "@/components/admin/people/groups";

export const metadata: Metadata = { title: "New person" };

// No instant shell: the admin layout's AdminChrome reads usePathname() outside <Suspense>, which blocks the
// prerender of every dynamic admin route (CLIENT_HOOK_DYNAMIC). Remove once that read is wrapped in Suspense.
export const instant = false;

type Params = Promise<{ group: string }>;

export default function Page({ params }: { params: Params }) {
  return (
    <Suspense>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: { params: Params }) {
  const { group } = await params;
  if (!isPeopleGroup(group)) notFound();
  return <PersonForm group={group} person={null} />;
}
