import "server-only";
import { cache } from "react";
import { leadIssueTitle, parseLeadIssue, toCsv, type StoredLead } from "@/lib/lead";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/schemas/lead";
import { addComment, getIssue, listComments, listIssues, updateIssue, type Issue, type IssueComment } from "./github";

// Leads are issues in the private back-office repo: one label out of LEAD_STATUSES is the status (closed for
// won / lost / spam), the body holds the fields (src/lib/lead.ts), notes are comments. Every comment written from
// here starts with an HTML comment naming the admin, because GitHub shows them all under the token's account.

export { LEAD_STATUSES };
export type { LeadStatus };

/** Statuses that close the issue. */
export const CLOSED_STATUSES: readonly LeadStatus[] = ["won", "lost", "spam"];

export const LEAD_PAGE_SIZE = 25;
/** How many issues the list loads at most (100 per GitHub page). */
const MAX_PAGES = 10;

export interface LeadSummary extends StoredLead {
  number: number;
  title: string;
  status: LeadStatus;
  state: "open" | "closed";
  createdAt: string;
  updatedAt: string;
  url: string;
  /** number of comments on the issue */
  notes: number;
}

export interface LeadNote {
  id: number;
  kind: "note" | "status";
  author: string;
  body: string;
  createdAt: string;
  from?: LeadStatus;
  to?: LeadStatus;
}

export interface LeadDetail extends LeadSummary {
  noteList: LeadNote[];
}

export type LeadFilter = LeadStatus | "all";
export const isLeadStatus = (s: string): s is LeadStatus => (LEAD_STATUSES as readonly string[]).includes(s);
export const isLeadFilter = (s: string): s is LeadFilter => s === "all" || isLeadStatus(s);

export function statusOf(issue: Pick<Issue, "labels">): LeadStatus {
  return issue.labels.map((l) => l.name).find(isLeadStatus) ?? "new";
}

export function issueToLead(issue: Issue): LeadSummary {
  const parsed = parseLeadIssue(issue.body);
  const m = /^Lead:\s*(.+?)\s+—\s+(.+)$/.exec(issue.title);
  const fields: StoredLead = parsed ?? {
    name: m?.[1] ?? issue.title,
    phone: "",
    project: m && m[2] !== "General" ? m[2] : undefined,
    source: issue.labels.map((l) => l.name).find((n) => n.startsWith("source:"))?.slice("source:".length) ?? "website",
    receivedAt: issue.created_at,
  };
  return {
    ...fields,
    receivedAt: fields.receivedAt || issue.created_at,
    number: issue.number,
    title: issue.title,
    status: statusOf(issue),
    state: issue.state,
    createdAt: issue.created_at,
    updatedAt: issue.updated_at,
    url: issue.html_url,
    notes: issue.comments,
  };
}

/** Every lead, newest first, loaded once per request (GitHub pages of 100, capped at MAX_PAGES). */
export const loadAllLeads = cache(async (): Promise<LeadSummary[]> => {
  const out: LeadSummary[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const batch = await listIssues({ state: "all", page, perPage: 100 });
    out.push(...batch.map(issueToLead));
    if (batch.length < 100) break;
  }
  return out;
});

export type LeadCounts = Record<LeadFilter, number>;

export function countLeads(leads: LeadSummary[]): LeadCounts {
  const counts = Object.fromEntries([...LEAD_STATUSES, "all"].map((s) => [s, 0])) as LeadCounts;
  for (const l of leads) {
    counts[l.status] += 1;
    counts.all += 1;
  }
  return counts;
}

const haystack = (l: LeadSummary) => [l.name, l.phone, l.email, l.project, l.source, l.message, String(l.number)].filter(Boolean).join("\n").toLowerCase();

/** Status filter and search over the loaded leads, with in-memory pagination. */
export function filterLeads(leads: LeadSummary[], opts: { status?: LeadFilter; q?: string }): LeadSummary[] {
  const q = opts.q?.trim().toLowerCase() ?? "";
  return leads.filter((l) => (opts.status && opts.status !== "all" ? l.status === opts.status : true) && (q ? haystack(l).includes(q) : true));
}

export interface LeadPage {
  rows: LeadSummary[];
  total: number;
  page: number;
  pages: number;
  counts: LeadCounts;
}

export async function listLeads(opts: { status?: LeadFilter; q?: string; page?: number; perPage?: number } = {}): Promise<LeadPage> {
  const all = await loadAllLeads();
  const filtered = filterLeads(all, opts);
  const perPage = opts.perPage ?? LEAD_PAGE_SIZE;
  const pages = Math.max(1, Math.ceil(filtered.length / perPage));
  const page = Math.min(Math.max(1, opts.page ?? 1), pages);
  return { rows: filtered.slice((page - 1) * perPage, page * perPage), total: filtered.length, page, pages, counts: countLeads(all) };
}

// ---------------------------------------------------------------------------
// Notes

const attr = (v: string) => v.replace(/"/g, "'").replace(/-->/g, "");

function noteBody(author: string, text: string) {
  return `<!-- fg:note by="${attr(author)}" -->\n${text.trim()}`;
}
function statusBody(author: string, from: LeadStatus, to: LeadStatus) {
  const label = (s: string) => s.replace(/-/g, " ");
  return `<!-- fg:status from="${from}" to="${to}" by="${attr(author)}" -->\nStatus changed from **${label(from)}** to **${label(to)}** by ${author}.`;
}

export function parseNote(c: IssueComment): LeadNote {
  const m = /^<!--\s*fg:(note|status)([^>]*)-->\s*\n?/.exec(c.body);
  const attrs = (s: string) => Object.fromEntries([...s.matchAll(/(\w+)="([^"]*)"/g)].map((x) => [x[1], x[2]]));
  if (!m) return { id: c.id, kind: "note", author: c.user?.login ?? "GitHub", body: c.body, createdAt: c.created_at };
  const a = attrs(m[2]);
  const body = c.body.slice(m[0].length);
  if (m[1] === "status") {
    return { id: c.id, kind: "status", author: a.by || c.user?.login || "GitHub", body, createdAt: c.created_at, from: isLeadStatus(a.from) ? a.from : undefined, to: isLeadStatus(a.to) ? a.to : undefined };
  }
  return { id: c.id, kind: "note", author: a.by || c.user?.login || "GitHub", body, createdAt: c.created_at };
}

export async function getLead(number: number): Promise<LeadDetail | null> {
  const issue = await getIssue(number);
  if (!issue) return null;
  const comments = await listComments(number);
  return { ...issueToLead(issue), noteList: comments.map(parseNote) };
}

/** Swap the status label, open or close the issue to match, and record who did it as a comment. */
export async function setLeadStatus(number: number, status: LeadStatus, author: string): Promise<LeadDetail> {
  const issue = await getIssue(number);
  if (!issue) throw new Error(`Lead #${number} no longer exists`);
  const from = statusOf(issue);
  const labels = [...issue.labels.map((l) => l.name).filter((n) => !isLeadStatus(n)), status];
  const state = CLOSED_STATUSES.includes(status) ? "closed" : "open";
  const updated = await updateIssue(number, { labels, state });
  if (from !== status) await addComment(number, statusBody(author, from, status));
  const comments = await listComments(number);
  return { ...issueToLead(updated), noteList: comments.map(parseNote) };
}

export async function addLeadNote(number: number, text: string, author: string): Promise<LeadNote> {
  const c = await addComment(number, noteBody(author, text));
  return parseNote(c);
}

// ---------------------------------------------------------------------------
// CSV

export async function leadsCsv(opts: { status?: LeadFilter; q?: string }): Promise<{ csv: string; count: number }> {
  const rows = filterLeads(await loadAllLeads(), opts);
  const csv = toCsv(
    ["Number", "Status", "Name", "Phone", "E-mail", "Project", "Source", "Message", "Page URL", "Received at (UTC)", "Notes", "GitHub"],
    rows.map((l) => [l.number, l.status, l.name, l.phone, l.email ?? "", l.project ?? "", l.source, l.message ?? "", l.pageUrl ?? "", l.receivedAt, l.notes, l.url]),
  );
  return { csv, count: rows.length };
}

/** For tests and the dashboard: the title an issue would get. */
export { leadIssueTitle };
