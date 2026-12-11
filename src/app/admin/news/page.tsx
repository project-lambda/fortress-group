import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "News" };

export default function Page() {
  return <Stub module="News" description="News items with body text and a published flag." />;
}
