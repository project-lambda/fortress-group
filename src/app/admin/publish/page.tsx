import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "Publish" };

export default function Page() {
  return <Stub module="Publish" description="Unpublished changes, the Publish button and run history." />;
}
