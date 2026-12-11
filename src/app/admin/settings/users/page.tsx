import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "Users" };

export default function Page() {
  return <Stub module="Users" description="Back-office accounts and passwords." />;
}
