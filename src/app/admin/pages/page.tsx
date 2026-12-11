import type { Metadata } from "next";
import PagesIndex from "@/components/admin/pages/PagesIndex";

export const metadata: Metadata = { title: "Pages" };

export default function Page() {
  return <PagesIndex />;
}
