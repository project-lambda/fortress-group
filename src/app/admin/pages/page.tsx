import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "Pages" };

export default function Page() {
  return <Stub module="Pages" description="About, story, mission, chairman, advisors, departments, CSR, contact and the concern pages." />;
}
