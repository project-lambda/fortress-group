import { Inbox } from "lucide-react";
import { Button, Card, EmptyState, PageHeader } from "@/components/admin/ui";

export default function LeadNotFound() {
  return (
    <>
      <PageHeader title="Lead not found" breadcrumbs={[{ label: "Leads", href: "/admin/leads" }, { label: "Not found" }]} />
      <Card>
        <EmptyState icon={<Inbox size={18} />} title="There is no lead with this number" description="It may have been deleted on GitHub, or the link is wrong." action={<Button href="/admin/leads">Back to leads</Button>} />
      </Card>
    </>
  );
}
