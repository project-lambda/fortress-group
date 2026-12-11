import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "Awards" };

export default function Page() {
  return <Stub module="Awards" description="Awards and recognitions." />;
}
