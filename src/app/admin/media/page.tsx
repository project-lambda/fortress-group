import type { Metadata } from "next";
import { Suspense } from "react";
import MediaLibrary, { type LibraryImage } from "@/components/admin/media/MediaLibrary";
import LoadError, { attempt } from "@/components/admin/projects/LoadError";
import { Card, PageHeader } from "@/components/admin/ui";
import { imageUsageMap, listImages } from "@/server/media";

export const metadata: Metadata = { title: "Media" };

export default function Page() {
  return (
    <>
      <PageHeader title="Media" description="The image library in public/images. Upload, rename (references follow) and delete what nothing uses." />
      <Suspense fallback={<Card className="h-80 animate-pulse" padded={false}><span className="sr-only">Loading images…</span></Card>}>
        <Loader />
      </Suspense>
    </>
  );
}

// One tree call for the files and one read of content/** for every usage count, at request time.
async function Loader() {
  const r = await attempt(Promise.all([listImages(), imageUsageMap()]));
  if (!r.ok) return <LoadError what="the image library" error={r.error} />;
  const [images, usages] = r.value;
  const library: LibraryImage[] = images.map((i) => ({ ...i, usages: usages[i.name] ?? [] }));
  return <MediaLibrary images={library} />;
}
