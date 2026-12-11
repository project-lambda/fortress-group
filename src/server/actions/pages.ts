"use server";
import { authorOf, requireUser } from "@/server/auth";
import { ContentError, writeDoc, type ContentPath } from "@/server/content";
import type { Author } from "@/server/github";
import { PAGE_SLUGS, pagesSchema, valuesSchema, type Pages, type Value } from "@/lib/schemas";

export interface FieldIssue {
  path: string;
  message: string;
}
export type SaveResult<T> = { ok: true; sha: string; commitSha: string; data: T } | { ok: false; error: string; issues?: FieldIssue[] };
export type PageSlug = keyof Pages;

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof ContentError || e instanceof Error ? e.message : "Something went wrong" });
const isPageSlug = (s: unknown): s is PageSlug => typeof s === "string" && (PAGE_SLUGS as string[]).includes(s);
// writeDoc's typed overload cannot resolve a generic `pages/${P}` path; the schema above already validated the data.
type WriteAny = (path: ContentPath, data: unknown, author: Author, opts?: { sha?: string; message?: string }) => Promise<{ sha: string; commitSha: string; data: unknown }>;
const writeAny = writeDoc as unknown as WriteAny;

// requireUser() stays outside the try blocks: its redirect to /admin/login must propagate, not become an error result.

/** Validate and commit one of content/pages/<page>.json (about, story, mission, chairman, advisors, departments, csr, contact). */
export async function savePage<P extends PageSlug>(page: P, input: unknown, sha: string): Promise<SaveResult<Pages[P]>> {
  const user = await requireUser();
  if (!isPageSlug(page)) return { ok: false, error: `Unknown page "${String(page)}"` };
  if (typeof sha !== "string" || !sha) return { ok: false, error: "Missing document version; reload the page and try again." };
  const parsed = pagesSchema.shape[page].safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Some fields need attention.", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) };
  }
  try {
    const r = await writeAny(`pages/${page}`, parsed.data, authorOf(user), { sha, message: `update page ${page}` });
    return { ok: true, sha: r.sha, commitSha: r.commitSha, data: r.data as Pages[P] };
  } catch (e) {
    return fail(e);
  }
}

/** Validate and commit content/values.json (the seven values on /about/mission). */
export async function saveValues(input: unknown, sha: string): Promise<SaveResult<Value[]>> {
  const user = await requireUser();
  if (typeof sha !== "string" || !sha) return { ok: false, error: "Missing document version; reload the page and try again." };
  const parsed = valuesSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Some values need attention.", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) };
  }
  try {
    const r = await writeDoc("values", parsed.data, authorOf(user), { sha, message: "update company values" });
    return { ok: true, sha: r.sha, commitSha: r.commitSha, data: r.data };
  } catch (e) {
    return fail(e);
  }
}
