import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return <Stub module="Settings" description="SEO, theme, splash, announcement bar, stats and hero copy." />;
}
