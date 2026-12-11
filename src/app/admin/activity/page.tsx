import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "Activity" };

export default function Page() {
  return <Stub module="Activity" description="Commit log of the content branch." />;
}
