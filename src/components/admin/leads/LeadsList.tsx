"use client";
import { Download, ExternalLink, Inbox, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LEAD_STATUSES } from "@/lib/schemas/lead";
import { exportLeadsCsv } from "@/server/actions/leads";
import type { LeadFilter, LeadPage, LeadSummary } from "@/server/leads";
import TimeAgo from "@/components/admin/activity/TimeAgo";
import { Button, Card, EmptyState, Input, PageHeader, StatusBadge, Table, Tabs, statusLabel } from "@/components/admin/ui";

const TABS: LeadFilter[] = [...LEAD_STATUSES, "all"];

function leadsHref(status: LeadFilter, q: string, page = 1) {
  const p = new URLSearchParams();
  if (status !== "new") p.set("status", status);
  if (q) p.set("q", q);
  if (page > 1) p.set("page", String(page));
  const s = p.toString();
  return `/admin/leads${s ? `?${s}` : ""}`;
}

export default function LeadsList({ data, status, q, repoUrl }: { data: LeadPage; status: LeadFilter; q: string; repoUrl: string }) {
  const router = useRouter();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  async function exportCsv() {
    setExporting(true);
    setExportError(null);
    const r = await exportLeadsCsv({ status, q });
    setExporting(false);
    if (!r.ok) {
      setExportError(r.error);
      return;
    }
    const url = URL.createObjectURL(new Blob([r.csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = r.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const first = data.total === 0 ? 0 : (data.page - 1) * 25 + 1;
  const last = Math.min(data.total, data.page * 25);

  return (
    <>
      <PageHeader
        title="Leads"
        description={`${data.counts.all} enquir${data.counts.all === 1 ? "y" : "ies"} from the website forms, ${data.counts.new} new.`}
        actions={
          <>
            <Button href={repoUrl} target="_blank" icon={<ExternalLink size={14} />}>
              Open on GitHub
            </Button>
            <Button variant="primary" icon={<Download size={14} />} loading={exporting} onClick={exportCsv} title="CSV of the leads in the current tab and search">
              Export CSV
            </Button>
          </>
        }
      />
      {exportError && (
        <p role="alert" className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {exportError}
        </p>
      )}
      <Tabs className="mb-4" value={status} tabs={TABS.map((s) => ({ id: s, label: s === "all" ? "All" : statusLabel(s), count: data.counts[s], href: leadsHref(s, q) }))} />

      <form action="/admin/leads" method="get" className="mb-3 flex flex-wrap items-center gap-2">
        {status !== "new" && <input type="hidden" name="status" value={status} />}
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <Input name="q" defaultValue={q} placeholder="Search name, phone, e-mail, project or message" className="pl-8" aria-label="Search leads" />
        </div>
        <Button type="submit">Search</Button>
        {q && (
          <Button variant="ghost" href={leadsHref(status, "")} icon={<X size={14} />}>
            Clear
          </Button>
        )}
      </form>

      <Card padded={false}>
        <Table<LeadSummary>
          rows={data.rows}
          rowKey={(l) => String(l.number)}
          onRowClick={(l) => router.push(`/admin/leads/${l.number}`)}
          empty={
            <EmptyState
              icon={<Inbox size={18} />}
              title={q ? "No leads match your search" : status === "all" ? "No leads yet" : `No ${status === "new" ? "new" : statusLabel(status).toLowerCase()} leads`}
              description={q ? "Try another word, or clear the search." : "New enquiries from the website appear here within seconds."}
            />
          }
          columns={[
            {
              key: "name",
              header: "Name",
              cell: (l) => (
                <div className="min-w-0">
                  <p className="font-medium">{l.name}</p>
                  <p className="truncate text-xs text-muted md:hidden">{l.project ?? "General"}</p>
                </div>
              ),
            },
            {
              key: "phone",
              header: "Phone",
              cell: (l) =>
                l.phone ? (
                  <a href={`tel:${l.phone.replace(/[^\d+]/g, "")}`} onClick={(e) => e.stopPropagation()} className="whitespace-nowrap text-brand hover:underline">
                    {l.phone}
                  </a>
                ) : (
                  <span className="text-muted">—</span>
                ),
            },
            { key: "project", header: "Project", hideOnMobile: true, cell: (l) => l.project ?? <span className="text-muted">General</span> },
            { key: "source", header: "Source", hideOnMobile: true, cell: (l) => <span className="font-mono text-xs text-muted">{l.source}</span> },
            { key: "received", header: "Received", cell: (l) => <TimeAgo iso={l.receivedAt} className="whitespace-nowrap text-muted" /> },
            { key: "status", header: "Status", cell: (l) => <StatusBadge status={l.status} /> },
            { key: "notes", header: "Notes", align: "right", hideOnMobile: true, cell: (l) => (l.notes ? l.notes : <span className="text-muted">0</span>) },
          ]}
        />
        {data.total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2 text-xs text-muted">
            <span>
              Showing {first}–{last} of {data.total}
            </span>
            <div className="flex items-center gap-1">
              <Button size="sm" href={leadsHref(status, q, data.page - 1)} disabled={data.page <= 1} className={data.page <= 1 ? "pointer-events-none opacity-50" : undefined}>
                Previous
              </Button>
              <span className="px-2">
                Page {data.page} of {data.pages}
              </span>
              <Button size="sm" href={leadsHref(status, q, data.page + 1)} disabled={data.page >= data.pages} className={data.page >= data.pages ? "pointer-events-none opacity-50" : undefined}>
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
