import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "Leads" };

export default function Page() {
  return <Stub module="Leads" description="Enquiries from the website forms." />;
}
