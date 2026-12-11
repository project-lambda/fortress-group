import type { Metadata } from "next";
import { Activity, FolderKanban, Image as ImageIcon, Inbox, Plus, Rocket } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PROJECT_STATUSES } from "@/lib/schemas/project";
import TimeAgo from "@/components/admin/activity/TimeAgo";
import { formatDhaka, formatDuration } from "@/components/admin/activity/time";
import ErrorNotice from "@/components/admin/dashboard/ErrorNotice";
import { settle } from "@/components/admin/dashboard/settle";
import { Button, Card, PageHeader, StatusBadge } from "@/components/admin/ui";
import { requireUser } from "@/server/auth";
import { readCollection } from "@/server/content";
import { loadAllLeads } from "@/server/leads";
import { getPublishState, listActivity } from "@/server/publish";

export const metadata: Metadata = { title: "Dashboard" };

const WIDE = "md:col-span-2 xl:col-span-3";

// Each card reads GitHub on its own behind Suspense, so a slow or failing call only affects that card.
export default function Page() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="What the site holds, who asked about it, and what is not live yet."
        actions={
          <>
            <Button href="/admin/projects/new" variant="primary" icon={<Plus size={14} />}>
              New project
            </Button>
            <Button href="/admin/media" icon={<ImageIcon size={14} />}>
              Media
            </Button>
            <Button href="/admin/publish" icon={<Rocket size={14} />}>
              Publish
            </Button>
            <Button href="/admin/leads" icon={<Inbox size={14} />}>
              Leads
            </Button>
          </>
        }
      />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
        <Suspense fallback={<Pulse title="Projects" />}>
          <Gate>
            <Suspense fallback={<Pulse title="Projects" />}>
              <ProjectsCard />
            </Suspense>
            <Suspense fallback={<Pulse title="New leads" />}>
              <LeadsCard />
            </Suspense>
            <Suspense fallback={<Pulse title="Publish" />}>
              <PublishCard />
            </Suspense>
            <Suspense fallback={<Pulse title="Recent activity" className={WIDE} />}>
              <ActivityCard />
            </Suspense>
          </Gate>
        </Suspense>
      </div>
    </>
  );
}

/** Checks the session once; the cards below only render for a signed-in user. */
async function Gate({ children }: { children: React.ReactNode }) {
  await requireUser();
  return children;
}

function Pulse({ title, className }: { title: string; className?: string }) {
  return (
    <Card title={title} className={className}>
      <div className="h-24 animate-pulse rounded bg-paper/80" aria-busy />
    </Card>
  );
}

const SmallLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="text-xs text-brand hover:underline">
    {children}
  </Link>
);

async function ProjectsCard() {
  const r = await settle(readCollection("projects"));
  if (!r.ok) return <ErrorNotice title="Projects could not be counted" error={r.error} />;
  const projects = r.value;
  const counts = Object.fromEntries(PROJECT_STATUSES.map((s) => [s, 0])) as Record<(typeof PROJECT_STATUSES)[number], number>;
  for (const p of projects) counts[p.data.status] += 1;
  const featured = projects.filter((p) => p.data.featured).length;
  return (
    <Card title="Projects" actions={<SmallLink href="/admin/projects">Manage</SmallLink>}>
      <div className="flex items-end gap-3">
        <FolderKanban size={22} className="mb-1 text-brand" />
        <p className="text-3xl font-semibold leading-none">{projects.length}</p>
        <p className="pb-0.5 text-xs text-muted">
          project{projects.length === 1 ? "" : "s"} on the site{featured ? `, ${featured} featured` : ""}
        </p>
      </div>
      <ul className="mt-4 grid gap-1.5 text-[13px]">
        {PROJECT_STATUSES.map((s) => (
          <li key={s} className="flex items-center justify-between gap-2">
            <StatusBadge status={s} />
            <span className="font-medium tabular-nums">{counts[s]}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

async function LeadsCard() {
  const r = await settle(loadAllLeads());
  if (!r.ok) return <ErrorNotice title="Leads could not be loaded" error={r.error} />;
  const leads = r.value;
  const fresh = leads.filter((l) => l.status === "new");
  const latest = fresh.slice(0, 5);
  return (
    <Card title="New leads" actions={<SmallLink href="/admin/leads">Open inbox</SmallLink>}>
      <div className="flex items-end gap-3">
        <Inbox size={22} className="mb-1 text-brand" />
        <p className="text-3xl font-semibold leading-none">{fresh.length}</p>
        <p className="pb-0.5 text-xs text-muted">waiting for a call · {leads.length} in total</p>
      </div>
      {latest.length === 0 ? (
        <p className="mt-4 text-xs text-muted">No new enquiries. New ones from the website appear here.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line text-[13px]">
          {latest.map((l) => (
            <li key={l.number}>
              <Link href={`/admin/leads/${l.number}`} className="flex items-center justify-between gap-2 py-1.5 hover:text-brand">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{l.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {l.project ?? "General"} · {l.phone}
                  </span>
                </span>
                <TimeAgo iso={l.receivedAt} className="shrink-0 text-xs text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

async function PublishCard() {
  const r = await settle(getPublishState());
  if (!r.ok) return <ErrorNotice title="Publish state could not be read" error={r.error} />;
  const s = r.value;
  const n = s.unpublished.length;
  const live = s.latest && s.latest.status !== "completed";
  return (
    <Card title="Publish" actions={<SmallLink href="/admin/publish">Open</SmallLink>}>
      <div className="flex items-end gap-3">
        <Rocket size={22} className="mb-1 text-brand" />
        <p className="text-3xl font-semibold leading-none">
          {n}
          {s.unpublishedTruncated ? "+" : ""}
        </p>
        <p className="pb-0.5 text-xs text-muted">
          unpublished change{n === 1 ? "" : "s"} on {s.branch}
        </p>
      </div>
      <dl className="mt-4 grid gap-1.5 text-[13px]">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-muted">Last publish</dt>
          <dd className="text-right">
            {s.lastSuccess ? (
              <>
                <TimeAgo iso={s.lastSuccess.startedAt} />
                <span className="block text-[11px] text-muted">
                  {formatDhaka(s.lastSuccess.startedAt)} · {formatDuration(s.lastSuccess.durationSec)}
                </span>
              </>
            ) : (
              <span className="text-muted">none found</span>
            )}
          </dd>
        </div>
        {live && s.latest && (
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted">Right now</dt>
            <dd>
              <StatusBadge status={s.latest.status === "in_progress" ? "in_progress" : "queued"} />
            </dd>
          </div>
        )}
      </dl>
      {n > 0 && !live && (
        <Button href="/admin/publish" variant="primary" size="sm" className="mt-4 w-full" icon={<Rocket size={14} />}>
          Review and publish
        </Button>
      )}
    </Card>
  );
}

async function ActivityCard() {
  const r = await settle(listActivity({ perPage: 8 }));
  if (!r.ok) return <ErrorNotice title="Activity could not be loaded" error={r.error} className={WIDE} />;
  const { commits } = r.value;
  return (
    <Card title="Recent activity" description="Latest commits on the content branch" className={WIDE} padded={false} actions={<SmallLink href="/admin/activity">Full log</SmallLink>}>
      {commits.length === 0 ? (
        <p className="px-4 py-6 text-xs text-muted">No commits yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {commits.map((c) => (
            <li key={c.sha} className="flex items-center gap-3 px-4 py-2 text-[13px]">
              <Activity size={14} className="shrink-0 text-muted" />
              <a href={c.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-medium hover:text-brand" title={c.subject}>
                {c.subject}
              </a>
              <span className="hidden shrink-0 text-xs text-muted sm:inline">
                {c.author}
                {c.backOffice && <span className="ml-1 rounded bg-brand-light px-1 text-[10px] text-brand-dark">back office</span>}
              </span>
              <TimeAgo iso={c.date} className="shrink-0 text-xs text-muted" />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
