import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "Projects" };

export default function Page() {
  return <Stub module="Projects" description="Every project of the portfolio: details, gallery, map pin, order." />;
}
