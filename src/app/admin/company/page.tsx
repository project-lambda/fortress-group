import type { Metadata } from "next";
import Stub from "@/components/admin/Stub";

export const metadata: Metadata = { title: "Company" };

export default function Page() {
  return <Stub module="Company" description="Name, contact details, socials, sister concerns and the film." />;
}
