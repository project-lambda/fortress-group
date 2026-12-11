import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "Media" };

export default function Page() {
  return <Stub module="Media" description="The image library in public/images with usage counts." />;
}
