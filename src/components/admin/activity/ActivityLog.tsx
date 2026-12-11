import { ExternalLink } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";
import type { ActivityCommit } from "@/server/publish";
import { Button, Card, PageHeader, Table, Tabs } from "@/components/admin/ui";
import TimeAgo from "./TimeAgo";
import { formatDhaka } from "./time";

function href(page: number, contentOnly: boolean) {
  const p = new URLSearchParams();
  if (page > 1) p.set("page", String(page));
  if (contentOnly) p.set("filter", "content");
  const s = p.toString();
  return `/admin/activity${s ? `?${s}` : ""}`;
}

/** Server component: one GitHub page of commits, optionally reduced to the `content:` saves on that page. */
export default function ActivityLog({ commits, page, hasMore, contentOnly, branch, repo }: { commits: ActivityCommit[]; page: number; hasMore: boolean; contentOnly: boolean; branch: string; repo: string }) {
  const rows = contentOnly ? commits.filter((c) => c.content) : commits;
  const contentCount = commits.filter((c) => c.content).length;
  return (
    <>
      <PageHeader
        title="Activity"
        description={`Every commit on ${branch} of ${repo}: back-office saves (content:) and code changes.`}
        actions={
          <Button href={`https://github.com/${repo}/commits/${branch}`} target="_blank" icon={<ExternalLink size={14} />}>
            Open on GitHub
          </Button>
        }
      />
      <Tabs
        className="mb-4"
        value={contentOnly ? "content" : "all"}
        tabs={[
          { id: "all", label: "All commits", href: href(page, false) },
          { id: "content", label: "Content only", count: contentCount, href: href(page, true) },
        ]}
      />
      <Card padded={false}>
        <Table<ActivityCommit>
          rows={rows}
          rowKey={(c) => c.sha}
          empty={contentOnly ? "No content saves on this page of the log" : "No commits"}
          columns={[
            {
              key: "subject",
              header: "Change",
              cell: (c) => (
                <div className="min-w-0">
                  <a href={c.url} target="_blank" rel="noreferrer" className={clsx("block truncate font-medium hover:text-brand", !c.content && "text-ink/80")} title={c.body ? `${c.subject}\n\n${c.body}` : c.subject}>
                    {c.subject}
                  </a>
                  <p className="text-xs text-muted md:hidden">
                    {c.author} · <TimeAgo iso={c.date} />
                  </p>
                </div>
              ),
            },
            {
              key: "author",
              header: "Author",
              hideOnMobile: true,
              cell: (c) => (
                <span className="whitespace-nowrap">
                  {c.author}
                  {c.backOffice && <span className="ml-1 rounded bg-brand-light px-1 text-[10px] text-brand-dark">back office</span>}
                </span>
              ),
            },
            {
              key: "date",
              header: "When",
              hideOnMobile: true,
              cell: (c) => (
                <span className="whitespace-nowrap">
                  <TimeAgo iso={c.date} />
                  <span className="block text-[11px] text-muted">{formatDhaka(c.date)}</span>
                </span>
              ),
            },
            {
              key: "sha",
              header: "Commit",
              align: "right",
              cell: (c) => (
                <a href={c.url} target="_blank" rel="noreferrer" className="font-mono text-xs text-muted hover:text-brand">
                  {c.shortSha}
                </a>
              ),
            },
          ]}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2 text-xs text-muted">
          <span>
            Page {page} · {commits.length} commit{commits.length === 1 ? "" : "s"}
            {contentOnly ? `, ${rows.length} content save${rows.length === 1 ? "" : "s"}` : ""}
          </span>
          <div className="flex items-center gap-1">
            {page > 1 ? (
              <Link href={href(page - 1, contentOnly)} className="rounded-md border border-line bg-white px-2.5 py-1 text-xs font-medium hover:bg-paper">
                Newer
              </Link>
            ) : (
              <span className="rounded-md border border-line px-2.5 py-1 text-xs opacity-50">Newer</span>
            )}
            {hasMore ? (
              <Link href={href(page + 1, contentOnly)} className="rounded-md border border-line bg-white px-2.5 py-1 text-xs font-medium hover:bg-paper">
                Older
              </Link>
            ) : (
              <span className="rounded-md border border-line px-2.5 py-1 text-xs opacity-50">Older</span>
            )}
          </div>
        </div>
      </Card>
    </>
  );
}
