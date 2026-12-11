"use client";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ConcernPage } from "@/lib/schemas";
import { Button, Card, PageHeader, StatusBadge, Table } from "../ui";
import { ViewOnSite } from "./fields";

/** /admin/pages/concern-pages: every content/concern-pages/*.json, sorted by order. */
export default function ConcernPagesList({ items }: { items: ConcernPage[] }) {
  const router = useRouter();
  return (
    <>
      <PageHeader
        title="Concern pages"
        description="One page per sister concern under /concerns. Click a row to edit."
        breadcrumbs={[{ label: "Pages", href: "/admin/pages" }, { label: "Concern pages" }]}
        actions={
          <>
            <ViewOnSite path="/concerns" />
            <Button href="/admin/pages/concern-pages/new" variant="primary" icon={<Plus size={14} />}>
              New concern page
            </Button>
          </>
        }
      />
      <Card padded={false}>
        <Table<ConcernPage>
          rows={items}
          rowKey={(c) => c.slug}
          onRowClick={(c) => router.push(`/admin/pages/concern-pages/${c.slug}`)}
          empty="No concern pages yet"
          columns={[
            { key: "order", header: "#", width: "48px", align: "center", cell: (c) => <span className="text-muted">{c.order}</span> },
            {
              key: "title",
              header: "Concern",
              cell: (c) => (
                <span className="block">
                  <span className="font-medium">{c.title}</span>
                  {c.tagline && <span className="block truncate text-xs text-muted">{c.tagline}</span>}
                </span>
              ),
            },
            { key: "slug", header: "Path", hideOnMobile: true, cell: (c) => <span className="font-mono text-xs text-muted">/concerns/{c.slug}</span> },
            { key: "sector", header: "Sector", hideOnMobile: true },
            { key: "status", header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
          ]}
        />
      </Card>
    </>
  );
}
