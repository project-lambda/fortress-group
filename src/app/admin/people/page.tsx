import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "People" };

export default function Page() {
  return <Stub module="People" description="Directors and the sales team." />;
}
