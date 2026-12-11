"use client";
import { CheckCircle2, ExternalLink, GitCommitHorizontal, Loader2, Rocket, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdminConfig } from "@/components/admin/AdminConfig";
import TimeAgo from "@/components/admin/activity/TimeAgo";
import { formatDhaka, formatDuration } from "@/components/admin/activity/time";
import { Button, Card, Confirm, StatusBadge, Table, useToast } from "@/components/admin/ui";
import { pollPublish, publishSite } from "@/server/actions/publish";
import type { ActivityCommit, PublishRun, PublishState } from "@/server/publish";

const POLL_MS = 5000;

function runLabel(run: PublishRun): string {
  if (run.status !== "completed") return run.status === "in_progress" ? "in_progress" : "queued";
  return run.conclusion ?? "completed";
}

interface Tracking {
  dispatchedAt: string;
  runId: number | null;
  latest: PublishRun | null;
}

export default function PublishPanel({ initial }: { initial: PublishState }) {
  const router = useRouter();
  const toast = useToast();
  const { previewUrl, siteUrl } = useAdminConfig();
  const [confirm, setConfirm] = useState(false);
  const [tracking, setTracking] = useState<Tracking | null>(() => {
    // a run already going when the page opens is followed too
    const l = initial.latest;
    return l && l.status !== "completed" ? { dispatchedAt: l.createdAt, runId: l.id, latest: l } : null;
  });
  const [pollError, setPollError] = useState<string | null>(null);

  const live = tracking?.latest ?? null;
  const running = Boolean(tracking) && (!live || live.status !== "completed");
  const [polls, setPolls] = useState(0);

  // Poll the newest run every 5 s while a publish is going. Each poll either updates `tracking` or bumps `polls`,
  // and either re-arms this effect; it stops (and refreshes the page data) once the run completes.
  useEffect(() => {
    if (!running || !tracking) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const r = await pollPublish();
      if (cancelled) return;
      if (!r.ok) {
        setPollError(r.error);
        setPolls((n) => n + 1);
        return;
      }
      setPollError(null);
      const latest = r.latest;
      // only the run we started counts: the one GitHub returned at dispatch, or the first workflow_dispatch run created after it
      const mine = Boolean(latest && (latest.id === tracking.runId || (tracking.runId === null && latest.event === "workflow_dispatch" && new Date(latest.createdAt).getTime() >= new Date(tracking.dispatchedAt).getTime() - 10_000)));
      if (!latest || !mine) {
        setPolls((n) => n + 1);
        return;
      }
      setTracking({ ...tracking, runId: latest.id, latest });
      if (latest.status === "completed") {
        if (latest.conclusion === "success") toast.success("Published: the public site is live with the latest content.");
        else toast.error(`Publish finished with status "${latest.conclusion ?? "unknown"}". Open the run for details.`);
        router.refresh();
      } else {
        setPolls((n) => n + 1);
      }
    }, POLL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [running, tracking, polls, router, toast]);

  async function publish() {
    const r = await publishSite();
    if (!r.ok) {
      toast.error(r.error);
      throw new Error(r.error);
    }
    setTracking({ dispatchedAt: r.dispatchedAt, runId: r.run?.id ?? null, latest: r.run });
    toast.info(r.run ? `Publish started (run #${r.run.number}).` : "Publish requested. Waiting for GitHub to start the run…");
  }

  const count = initial.unpublished.length;
  const last = initial.lastSuccess;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold leading-tight">Publish</h1>
          <p className="mt-1 text-xs text-muted">Saves land on the content branch and show on the preview within minutes. Publishing rebuilds the public site from them.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button href={previewUrl} target="_blank" icon={<ExternalLink size={14} />}>
            Preview
          </Button>
          <Button href={siteUrl} target="_blank" variant="ghost" icon={<ExternalLink size={14} />}>
            Live site
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3 [&>*]:min-w-0">
        <div className="grid gap-5 lg:col-span-2 [&>*]:min-w-0">
          <Card
            title={count === 0 ? "Nothing to publish" : `${count}${initial.unpublishedTruncated ? "+" : ""} unpublished change${count === 1 ? "" : "s"}`}
            description={last ? `Commits on ${initial.branch} since the last successful publish.` : `No successful publish found in the last runs; showing the newest commits on ${initial.branch}.`}
            padded={false}
          >
            {count === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted">Every save on {initial.branch} has been published. Publishing again rebuilds the same site.</p>
            ) : (
              <ul className="divide-y divide-line">
                {initial.unpublished.map((c) => (
                  <CommitRow key={c.sha} c={c} />
                ))}
              </ul>
            )}
          </Card>

          <Card title="History" description={`Last ${initial.runs.length} runs of ${initial.workflow} in ${initial.repo}`} padded={false}>
            <Table<PublishRun>
              rows={initial.runs}
              rowKey={(r) => String(r.id)}
              columns={[
                { key: "number", header: "Run", width: "70px", cell: (r) => <a href={r.url} target="_blank" rel="noreferrer" className="font-mono text-xs text-brand hover:underline">#{r.number}</a> },
                { key: "status", header: "Status", cell: (r) => <StatusBadge status={runLabel(r)} /> },
                { key: "event", header: "Trigger", hideOnMobile: true, cell: (r) => <span className="text-xs text-muted">{r.event === "workflow_dispatch" ? "Publish button" : r.event === "repository_dispatch" ? "Code push (site)" : r.event}</span> },
                { key: "started", header: "Started", cell: (r) => <TimeAgo iso={r.startedAt} className="whitespace-nowrap" /> },
                { key: "duration", header: "Duration", align: "right", hideOnMobile: true, cell: (r) => formatDuration(r.durationSec) },
              ]}
              empty="No runs yet"
            />
          </Card>
        </div>

        <div className="grid content-start gap-5 [&>*]:min-w-0">
          <Card>
            <Button variant="primary" className="h-11 w-full text-sm" icon={running ? <Loader2 size={16} className="animate-spin" /> : <Rocket size={16} />} disabled={running} onClick={() => setConfirm(true)}>
              {running ? "Publishing…" : "Publish to the live site"}
            </Button>
            <p className="mt-2 text-center text-[11px] text-muted">Takes 3 to 5 minutes. The site keeps serving the old version until the build succeeds.</p>
            {tracking && <LiveStatus tracking={tracking} error={pollError} />}
          </Card>

          <Card title="Last successful publish">
            {last ? (
              <dl className="grid gap-2 text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted">When</dt>
                  <dd className="text-right">
                    <TimeAgo iso={last.startedAt} />
                    <span className="block text-[11px] text-muted">{formatDhaka(last.startedAt)}</span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted">Duration</dt>
                  <dd>{formatDuration(last.durationSec)}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted">Run</dt>
                  <dd>
                    <a href={last.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand hover:underline">
                      #{last.number} <ExternalLink size={12} />
                    </a>
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-xs text-muted">No successful run in the last {initial.runs.length} runs.</p>
            )}
          </Card>
        </div>
      </div>

      <Confirm open={confirm} onClose={() => setConfirm(false)} onConfirm={publish} title="Publish the public site?" confirmLabel="Publish now">
        {count === 0 ? (
          <p>There are no unpublished changes on {initial.branch}; this rebuilds the live site as it is.</p>
        ) : (
          <p>
            This publishes {count}{initial.unpublishedTruncated ? "+" : ""} change{count === 1 ? "" : "s"} from <span className="font-mono text-xs">{initial.branch}</span> to {siteUrl.replace(/^https?:\/\//, "")}. The deploy takes 3 to 5 minutes.
          </p>
        )}
      </Confirm>
    </>
  );
}

function LiveStatus({ tracking, error }: { tracking: Tracking; error: string | null }) {
  const run = tracking.latest;
  const label = run ? runLabel(run) : "queued";
  const done = run?.status === "completed";
  return (
    <div className="mt-4 rounded-md border border-line bg-paper/60 p-3 text-xs">
      <div className="flex items-center gap-2">
        {done ? run?.conclusion === "success" ? <CheckCircle2 size={16} className="text-emerald-600" /> : <XCircle size={16} className="text-red-600" /> : <Loader2 size={16} className="animate-spin text-brand" />}
        <StatusBadge status={label} />
        {run ? (
          <a href={run.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-brand hover:underline">
            Run #{run.number} <ExternalLink size={12} />
          </a>
        ) : (
          <span className="ml-auto text-muted">waiting for GitHub…</span>
        )}
      </div>
      <p className="mt-1.5 text-muted">
        {done
          ? run?.conclusion === "success"
            ? `Finished in ${formatDuration(run.durationSec)}. The live site is up to date.`
            : `The run ended with "${run?.conclusion}". Open it on GitHub to see the failing step.`
          : run
            ? `Started ${formatDhaka(run.startedAt)}; checking every 5 seconds.`
            : `Requested ${formatDhaka(tracking.dispatchedAt)}; checking every 5 seconds.`}
      </p>
      {error && <p className="mt-1 text-red-700">{error}</p>}
    </div>
  );
}

function CommitRow({ c }: { c: ActivityCommit }) {
  return (
    <li className="flex items-start gap-3 px-4 py-2.5">
      <GitCommitHorizontal size={16} className="mt-0.5 shrink-0 text-muted" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium" title={c.subject}>
          {c.subject}
        </p>
        <p className="text-xs text-muted">
          {c.author}
          {c.backOffice && <span className="ml-1 rounded bg-brand-light px-1 text-[10px] text-brand-dark">back office</span>} · <TimeAgo iso={c.date} />
        </p>
      </div>
      <a href={c.url} target="_blank" rel="noreferrer" className="shrink-0 font-mono text-[11px] text-muted hover:text-brand">
        {c.shortSha}
      </a>
    </li>
  );
}
