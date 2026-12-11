import "server-only";
import { cache } from "react";
import { CONTENT_BRANCH, CONTENT_REPO, PUBLISH_REPO, PUBLISH_WORKFLOW, dispatchWorkflow, listCommits, listRuns, type Commit, type WorkflowRun } from "./github";

// Publish = workflow_dispatch of deploy.yml in the apps repo, which rebuilds emroze.dev (and pulls this repo in).
// "Unpublished" = commits on the content branch newer than the start of the last successful run.
// This file also maps commits for /admin/activity and the dashboard, since they share the shapes below.

export type RunStatus = "queued" | "in_progress" | "completed" | "waiting" | "pending" | "requested" | string;

export interface PublishRun {
  id: number;
  number: number;
  status: RunStatus;
  conclusion: WorkflowRun["conclusion"];
  /** when the run actually started (falls back to creation) */
  startedAt: string;
  createdAt: string;
  updatedAt: string;
  /** seconds, for completed runs */
  durationSec: number | null;
  url: string;
  event: string;
  title: string;
}

export interface ActivityCommit {
  sha: string;
  shortSha: string;
  /** first line */
  subject: string;
  body: string;
  /** "Abdullah Emroze" or, for back-office saves, the admin's name without the " via back office" suffix */
  author: string;
  /** true for commits made from the back office */
  backOffice: boolean;
  /** true for `content:` commits */
  content: boolean;
  date: string;
  url: string;
}

export interface PublishState {
  repo: string;
  workflow: string;
  branch: string;
  contentRepo: string;
  lastSuccess: PublishRun | null;
  latest: PublishRun | null;
  runs: PublishRun[];
  unpublished: ActivityCommit[];
  /** true when the unpublished list hit its cap */
  unpublishedTruncated: boolean;
}

const UNPUBLISHED_CAP = 50;

export function toRun(r: WorkflowRun): PublishRun {
  const startedAt = (r as WorkflowRun & { run_started_at?: string }).run_started_at ?? r.created_at;
  const title = (r as WorkflowRun & { display_title?: string }).display_title ?? `Run #${r.run_number}`;
  const done = r.status === "completed";
  return {
    id: r.id,
    number: r.run_number,
    status: r.status,
    conclusion: r.conclusion,
    startedAt,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    durationSec: done ? Math.max(0, Math.round((new Date(r.updated_at).getTime() - new Date(startedAt).getTime()) / 1000)) : null,
    url: r.html_url,
    event: r.event,
    title,
  };
}

/** One word for a badge: queued / in progress / success / failure / cancelled. */
export function runLabel(run: PublishRun): string {
  if (run.status !== "completed") return run.status === "in_progress" ? "in_progress" : "queued";
  return run.conclusion ?? "completed";
}

export function toActivity(c: Commit): ActivityCommit {
  const message = c.commit.message ?? "";
  const nl = message.indexOf("\n");
  const subject = nl === -1 ? message : message.slice(0, nl);
  const rawAuthor = c.commit.author?.name ?? c.commit.committer?.name ?? "unknown";
  const backOffice = / via back office$/.test(rawAuthor);
  return {
    sha: c.sha,
    shortSha: c.sha.slice(0, 7),
    subject,
    body: nl === -1 ? "" : message.slice(nl + 1).trim(),
    author: backOffice ? rawAuthor.replace(/ via back office$/, "") : rawAuthor,
    backOffice,
    content: /^content:/i.test(subject),
    date: c.commit.author?.date ?? c.commit.committer?.date ?? "",
    url: c.html_url,
  };
}

export const loadRuns = cache(async (perPage = 10): Promise<PublishRun[]> => (await listRuns({ perPage })).map(toRun));

export async function getLatestRun(): Promise<PublishRun | null> {
  const runs = await listRuns({ perPage: 1 });
  return runs[0] ? toRun(runs[0]) : null;
}

/** Commits on the content branch since `since` (ISO), newest first; capped. */
export async function unpublishedSince(since: string | null): Promise<{ commits: ActivityCommit[]; truncated: boolean }> {
  const commits = await listCommits(since ? { since, perPage: UNPUBLISHED_CAP } : { perPage: UNPUBLISHED_CAP });
  return { commits: commits.map(toActivity), truncated: commits.length >= UNPUBLISHED_CAP };
}

export const getPublishState = cache(async (): Promise<PublishState> => {
  const runs = await loadRuns(10);
  const lastSuccess = runs.find((r) => r.status === "completed" && r.conclusion === "success") ?? null;
  const { commits, truncated } = await unpublishedSince(lastSuccess?.startedAt ?? null);
  return {
    repo: PUBLISH_REPO,
    workflow: PUBLISH_WORKFLOW,
    branch: CONTENT_BRANCH,
    contentRepo: CONTENT_REPO,
    lastSuccess,
    latest: runs[0] ?? null,
    runs,
    unpublished: commits,
    unpublishedTruncated: truncated,
  };
});

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Dispatch the deploy workflow and wait a few seconds for GitHub to list the new run. Returns the run when it
 * showed up, otherwise null (the client keeps polling the latest run either way).
 */
export async function startPublish(): Promise<{ dispatchedAt: string; run: PublishRun | null }> {
  const dispatchedAt = new Date().toISOString();
  const before = (await listRuns({ perPage: 1 }))[0]?.id ?? 0;
  await dispatchWorkflow({}, { ref: "main" });
  for (let i = 0; i < 5; i++) {
    await sleep(1500);
    const latest = (await listRuns({ perPage: 1 }))[0];
    if (latest && latest.id !== before && latest.event === "workflow_dispatch") return { dispatchedAt, run: toRun(latest) };
  }
  return { dispatchedAt, run: null };
}

/** Commit log of the content branch, one GitHub page at a time. */
export async function listActivity(opts: { page?: number; perPage?: number } = {}): Promise<{ commits: ActivityCommit[]; hasMore: boolean }> {
  const perPage = opts.perPage ?? 30;
  const commits = await listCommits({ page: opts.page ?? 1, perPage });
  return { commits: commits.map(toActivity), hasMore: commits.length === perPage };
}
