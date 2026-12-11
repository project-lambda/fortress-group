import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "Areas" };

export default function Page() {
  return <Stub module="Areas" description="Locations; project counts are derived." />;
}
