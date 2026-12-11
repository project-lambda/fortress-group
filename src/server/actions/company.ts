"use server";
import { authorOf, requireUser } from "@/server/auth";
import { ContentError, writeDoc } from "@/server/content";
import { companySchema, type Company } from "@/lib/schemas";

export interface FieldIssue {
  /** dotted path into the document, e.g. "socials.facebook" or "sisterConcerns.2" */
  path: string;
  message: string;
}
export type SaveResult<T> = { ok: true; sha: string; commitSha: string; data: T } | { ok: false; error: string; issues?: FieldIssue[] };

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof ContentError || e instanceof Error ? e.message : "Something went wrong" });

// requireUser() stays outside the try blocks: its redirect to /admin/login must propagate, not become an error result.

/** Validate and commit content/company.json. `sha` is the blob sha from the last read or save. */
export async function saveCompany(input: unknown, sha: string): Promise<SaveResult<Company>> {
  const user = await requireUser();
  if (typeof sha !== "string" || !sha) return { ok: false, error: "Missing document version; reload the page and try again." };
  const parsed = companySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Some fields need attention.", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) };
  }
  try {
    const r = await writeDoc("company", parsed.data, authorOf(user), { sha, message: "update company details" });
    return { ok: true, sha: r.sha, commitSha: r.commitSha, data: r.data };
  } catch (e) {
    return fail(e);
  }
}
