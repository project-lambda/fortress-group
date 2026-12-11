import type { Metadata } from "next";
import UiKitDemo from "@/components/admin/UiKitDemo";

export const metadata: Metadata = { title: "UI kit" };

// Reference and test harness for src/components/admin/ui (not in the sidebar). ImagePicker here uploads for real.
export default function Page() {
  return <UiKitDemo />;
}
