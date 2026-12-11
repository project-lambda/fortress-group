import "server-only";

// Fetch-based GitHub REST client (no Octokit). Token from GITHUB_TOKEN; repos from env with the plan's defaults.
// Every error surfaces as a GitHubError with a message that can be shown to an admin as is.

export const CONTENT_REPO = process.env.CONTENT_REPO ?? "project-lambda/fortress-group";
export const CONTENT_BRANCH = process.env.CONTENT_BRANCH ?? "main";
export const BACKOFFICE_REPO = process.env.BACKOFFICE_REPO ?? "project-lambda/fortress-backoffice";
export const PUBLISH_REPO = process.env.PUBLISH_REPO ?? "project-lambda/apps";
export const PUBLISH_WORKFLOW = process.env.PUBLISH_WORKFLOW ?? "deploy.yml";

const API = "https://api.github.com";

export type GitHubErrorCode = "unauthorized" | "forbidden" | "not-found" | "conflict" | "validation" | "rate-limited" | "unknown";

export class GitHubError extends Error {
  status: number;
  code: GitHubErrorCode;
  constructor(status: number, code: GitHubErrorCode, message: string) {
    super(message);
    this.name = "GitHubError";
    this.status = status;
    this.code = code;
  }
}

/** The admin performing a change: commits are authored "<name> via back office" <email>. */
export interface Author {
  name: string;
  email: string;
}

/** Which repo/branch a content call targets; defaults to CONTENT_REPO / CONTENT_BRANCH. */
export interface RepoRef {
  repo?: string;
  branch?: string;
}

export interface FileEntry {
  path: string;
  sha: string;
  size: number;
  /** utf-8 text */
  content: string;
}

export interface TreeEntry {
  /** relative to the requested directory */
  path: string;
  sha: string;
  size: number;
  type: "blob" | "tree";
}

export interface IssueUser {
  login: string;
}
export interface Issue {
  number: number;
  title: string;
  body: string | null;
  state: "open" | "closed";
  labels: { name: string }[];
  created_at: string;
  updated_at: string;
  html_url: string;
  comments: number;
  user: IssueUser | null;
}
export interface IssueComment {
  id: number;
  body: string;
  created_at: string;
  user: IssueUser | null;
}
export interface WorkflowRun {
  id: number;
  status: "queued" | "in_progress" | "completed" | string;
  conclusion: "success" | "failure" | "cancelled" | "skipped" | "timed_out" | null;
  event: string;
  created_at: string;
  updated_at: string;
  html_url: string;
  run_number: number;
}
export interface Commit {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author: { name: string; email: string; date: string } | null;
    committer: { name: string; email: string; date: string } | null;
  };
}

export const toBase64 = (data: string | Uint8Array) => (typeof data === "string" ? Buffer.from(data, "utf8") : Buffer.from(data)).toString("base64");
export const fromBase64 = (b64: string) => Buffer.from(b64.replace(/\s/g, ""), "base64");

function token() {
  const t = process.env.GITHUB_TOKEN;
  if (!t) throw new GitHubError(401, "unauthorized", "GITHUB_TOKEN is not set on the server. Add it to .env.local (locally: GITHUB_TOKEN=$(gh auth token)) or to the Vercel project.");
  return t;
}

const encodePath = (p: string) => p.split("/").map(encodeURIComponent).join("/");

async function readError(res: Response): Promise<GitHubError> {
  let detail = "";
  try {
    const j = (await res.json()) as { message?: string; errors?: unknown[] };
    detail = j.message ?? "";
    if (Array.isArray(j.errors) && j.errors.length) detail += ` (${j.errors.map((e) => (typeof e === "string" ? e : JSON.stringify(e))).join("; ")})`;
  } catch {
    /* no JSON body */
  }
  const remaining = res.headers.get("x-ratelimit-remaining");
  const retryAfter = res.headers.get("retry-after");
  if ((res.status === 403 || res.status === 429) && (remaining === "0" || retryAfter || /rate limit/i.test(detail))) {
    const reset = res.headers.get("x-ratelimit-reset");
    const when = retryAfter ? `in ${retryAfter}s` : reset ? `at ${new Date(Number(reset) * 1000).toLocaleTimeString()}` : "shortly";
    return new GitHubError(res.status, "rate-limited", `GitHub API rate limit reached. Try again ${when}.`);
  }
  switch (res.status) {
    case 401:
      return new GitHubError(401, "unauthorized", "GitHub rejected the token (401). Check GITHUB_TOKEN: it may be expired or revoked.");
    case 403:
      return new GitHubError(403, "forbidden", `GitHub refused the request (403): ${detail || "the token lacks permission for this repository"}. The fine-grained token needs Contents read/write (and Issues / Actions where used).`);
    case 404:
      return new GitHubError(404, "not-found", `Not found on GitHub (404): ${detail || "check the repository, branch and path"}. A fine-grained token without access to the repository also produces 404.`);
    case 409:
      return new GitHubError(409, "conflict", `GitHub reported a conflict (409): ${detail || "the file changed since it was loaded"}. Reload and try again.`);
    case 422:
      return new GitHubError(422, "validation", `GitHub could not apply the change (422): ${detail || "invalid request"}.`);
    default:
      return new GitHubError(res.status, "unknown", `GitHub API error ${res.status}: ${detail || res.statusText}`);
  }
}

async function gh<T>(method: string, path: string, body?: unknown, init?: { raw?: boolean }): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token()}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "fortress-back-office",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) throw await readError(res);
  if (res.status === 204 || init?.raw) return undefined as T;
  return (await res.json()) as T;
}

const isShaConflict = (e: unknown) => e instanceof GitHubError && (e.code === "conflict" || (e.code === "validation" && /sha/i.test(e.message)));

// ---------------------------------------------------------------------------
// Contents

/** Read a text file. Returns null when the path does not exist on the branch. */
export async function getFile(path: string, ref: RepoRef = {}): Promise<FileEntry | null> {
  const repo = ref.repo ?? CONTENT_REPO;
  const branch = ref.branch ?? CONTENT_BRANCH;
  try {
    const f = await gh<{ path: string; sha: string; size: number; content?: string; encoding?: string; type: string; download_url?: string }>(
      "GET",
      `/repos/${repo}/contents/${encodePath(path)}?ref=${encodeURIComponent(branch)}`,
    );
    if (f.type !== "file") throw new GitHubError(422, "validation", `${path} is a ${f.type}, not a file`);
    let content: string;
    if (f.encoding === "base64" && typeof f.content === "string") content = fromBase64(f.content).toString("utf8");
    else if (f.download_url) content = await (await fetch(f.download_url, { headers: { Authorization: `Bearer ${token()}` }, cache: "no-store" })).text(); // files over 1 MB
    else content = "";
    return { path: f.path, sha: f.sha, size: f.size, content };
  } catch (e) {
    if (e instanceof GitHubError && e.code === "not-found") return null;
    throw e;
  }
}

/**
 * Create or update a file in one commit. Pass the current sha when updating; when GitHub answers 409/422 because
 * the sha is stale, the current sha is fetched once and the write retried.
 */
export async function putFile(
  path: string,
  content: string | Uint8Array,
  message: string,
  author: Author,
  opts: { sha?: string } & RepoRef = {},
): Promise<{ sha: string; commitSha: string }> {
  const repo = opts.repo ?? CONTENT_REPO;
  const branch = opts.branch ?? CONTENT_BRANCH;
  const who = { name: `${author.name} via back office`, email: author.email };
  const attempt = async (sha: string | undefined) =>
    gh<{ content: { sha: string }; commit: { sha: string } }>("PUT", `/repos/${repo}/contents/${encodePath(path)}`, {
      message,
      content: toBase64(content),
      branch,
      ...(sha ? { sha } : {}),
      author: who,
      committer: who,
    });
  try {
    const r = await attempt(opts.sha);
    return { sha: r.content.sha, commitSha: r.commit.sha };
  } catch (e) {
    if (!isShaConflict(e)) throw e;
    const current = await getFile(path, { repo, branch });
    const r = await attempt(current?.sha);
    return { sha: r.content.sha, commitSha: r.commit.sha };
  }
}

/** Delete a file in one commit; the sha is looked up when not given. */
export async function deleteFile(path: string, message: string, author: Author, opts: { sha?: string } & RepoRef = {}): Promise<{ commitSha: string }> {
  const repo = opts.repo ?? CONTENT_REPO;
  const branch = opts.branch ?? CONTENT_BRANCH;
  const who = { name: `${author.name} via back office`, email: author.email };
  let sha = opts.sha;
  if (!sha) {
    const f = await getFile(path, { repo, branch });
    if (!f) throw new GitHubError(404, "not-found", `${path} does not exist on ${branch}`);
    sha = f.sha;
  }
  const attempt = (s: string) => gh<{ commit: { sha: string } }>("DELETE", `/repos/${repo}/contents/${encodePath(path)}`, { message, sha: s, branch, author: who, committer: who });
  try {
    return { commitSha: (await attempt(sha)).commit.sha };
  } catch (e) {
    if (!isShaConflict(e)) throw e;
    const f = await getFile(path, { repo, branch });
    if (!f) return { commitSha: "" }; // already gone
    return { commitSha: (await attempt(f.sha)).commit.sha };
  }
}

/** List a directory (recursively) with blob sizes, via the Git Trees API. Empty array when the directory is missing. */
export async function getTree(path: string, ref: RepoRef = {}): Promise<TreeEntry[]> {
  const repo = ref.repo ?? CONTENT_REPO;
  const branch = ref.branch ?? CONTENT_BRANCH;
  try {
    const t = await gh<{ tree: { path: string; sha: string; size?: number; type: "blob" | "tree" }[]; truncated: boolean }>(
      "GET",
      `/repos/${repo}/git/trees/${encodeURIComponent(`${branch}:${path}`)}?recursive=1`,
    );
    return t.tree.map((e) => ({ path: e.path, sha: e.sha, size: e.size ?? 0, type: e.type }));
  } catch (e) {
    if (e instanceof GitHubError && e.code === "not-found") return [];
    throw e;
  }
}

// ---------------------------------------------------------------------------
// Issues (leads live in the private back-office repo)

export async function createIssue(title: string, body: string, labels: string[] = [], repo = BACKOFFICE_REPO): Promise<Issue> {
  return gh<Issue>("POST", `/repos/${repo}/issues`, { title, body, labels });
}

export async function listIssues(
  opts: { state?: "open" | "closed" | "all"; labels?: string[]; page?: number; perPage?: number; since?: string; repo?: string } = {},
): Promise<Issue[]> {
  const q = new URLSearchParams({ state: opts.state ?? "all", per_page: String(opts.perPage ?? 50), page: String(opts.page ?? 1), sort: "created", direction: "desc" });
  if (opts.labels?.length) q.set("labels", opts.labels.join(","));
  if (opts.since) q.set("since", opts.since);
  const issues = await gh<(Issue & { pull_request?: unknown })[]>("GET", `/repos/${opts.repo ?? BACKOFFICE_REPO}/issues?${q}`);
  return issues.filter((i) => !i.pull_request);
}

export async function updateIssue(
  number: number,
  patch: { title?: string; body?: string; state?: "open" | "closed"; labels?: string[] },
  repo = BACKOFFICE_REPO,
): Promise<Issue> {
  return gh<Issue>("PATCH", `/repos/${repo}/issues/${number}`, patch);
}

export async function addComment(number: number, body: string, repo = BACKOFFICE_REPO): Promise<IssueComment> {
  return gh<IssueComment>("POST", `/repos/${repo}/issues/${number}/comments`, { body });
}

export async function listComments(number: number, repo = BACKOFFICE_REPO): Promise<IssueComment[]> {
  return gh<IssueComment[]>("GET", `/repos/${repo}/issues/${number}/comments?per_page=100`);
}

// ---------------------------------------------------------------------------
// Actions (Publish = workflow_dispatch on the apps repo) and history

export async function dispatchWorkflow(
  inputs: Record<string, string> = {},
  opts: { repo?: string; workflow?: string; ref?: string } = {},
): Promise<void> {
  await gh<void>("POST", `/repos/${opts.repo ?? PUBLISH_REPO}/actions/workflows/${encodeURIComponent(opts.workflow ?? PUBLISH_WORKFLOW)}/dispatches`, {
    ref: opts.ref ?? "main",
    inputs,
  });
}

export async function listRuns(opts: { repo?: string; workflow?: string; perPage?: number; page?: number } = {}): Promise<WorkflowRun[]> {
  const q = new URLSearchParams({ per_page: String(opts.perPage ?? 10), page: String(opts.page ?? 1) });
  const r = await gh<{ workflow_runs: WorkflowRun[] }>("GET", `/repos/${opts.repo ?? PUBLISH_REPO}/actions/workflows/${encodeURIComponent(opts.workflow ?? PUBLISH_WORKFLOW)}/runs?${q}`);
  return r.workflow_runs;
}

export async function listCommits(
  opts: { path?: string; since?: string; until?: string; perPage?: number; page?: number } & RepoRef = {},
): Promise<Commit[]> {
  const q = new URLSearchParams({ sha: opts.branch ?? CONTENT_BRANCH, per_page: String(opts.perPage ?? 30), page: String(opts.page ?? 1) });
  if (opts.path) q.set("path", opts.path);
  if (opts.since) q.set("since", opts.since);
  if (opts.until) q.set("until", opts.until);
  return gh<Commit[]>("GET", `/repos/${opts.repo ?? CONTENT_REPO}/commits?${q}`);
}

// ---------------------------------------------------------------------------
// Appended by the Leads / Publish module (S5): labels, single issue and run lookups

export interface LabelSpec {
  name: string;
  /** 6 hex digits without "#" */
  color?: string;
  description?: string;
}

/** Create labels that do not exist yet; a label that already exists (422) is left as it is. */
export async function ensureLabels(labels: LabelSpec[], repo = BACKOFFICE_REPO): Promise<void> {
  for (const l of labels) {
    try {
      await gh<unknown>("POST", `/repos/${repo}/labels`, { name: l.name, color: l.color ?? "ededed", description: l.description ?? "" });
    } catch (e) {
      if (e instanceof GitHubError && e.code === "validation") continue;
      throw e;
    }
  }
}

/** One issue by number; null when it does not exist (or is a pull request). */
export async function getIssue(number: number, repo = BACKOFFICE_REPO): Promise<Issue | null> {
  try {
    const i = await gh<Issue & { pull_request?: unknown }>("GET", `/repos/${repo}/issues/${number}`);
    return i.pull_request ? null : i;
  } catch (e) {
    if (e instanceof GitHubError && e.code === "not-found") return null;
    throw e;
  }
}

/** Fields of a run that listRuns' WorkflowRun does not type but GitHub always sends. */
export interface WorkflowRunDetail extends WorkflowRun {
  run_started_at: string;
  display_title: string;
  head_sha: string;
  head_branch: string | null;
}

/** One workflow run by id (status, conclusion, start time). */
export async function getRun(id: number, repo = PUBLISH_REPO): Promise<WorkflowRunDetail> {
  return gh<WorkflowRunDetail>("GET", `/repos/${repo}/actions/runs/${id}`);
}
