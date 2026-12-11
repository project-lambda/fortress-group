import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return <Stub module="Dashboard" description="Counts, new leads, last publish and recent activity." />;
}
