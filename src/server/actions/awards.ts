"use server";
import { awardsSchema, z, type Award } from "@/lib/schemas";
import { authorOf, requireUser } from "@/server/auth";
import { writeDoc } from "@/server/content";
import type { ActionResult } from "./media";

// content/awards.json is edited as one list; Save writes the whole array in one commit.

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });
const firstIssue = (e: z.ZodError) => e.issues[0] ? `award ${Number(e.issues[0].path[0]) + 1} ${e.issues[0].path.slice(1).join(".")}: ${e.issues[0].message}` : "Invalid input";

// requireUser() stays outside the try block: its redirect to /admin/login must propagate.

/** Replace the awards list. `sha` is the blob sha the editor loaded (a stale one is retried by the GitHub client). */
export async function saveAwards(input: { awards: Award[]; sha: string | null }): Promise<ActionResult<{ awards: Award[]; sha: string; commitSha: string }>> {
  const user = await requireUser();
  const parsed = z.object({ awards: awardsSchema, sha: z.string().nullable() }).safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const slugs = parsed.data.awards.map((a) => a.slug);
  const dup = slugs.find((s, i) => slugs.indexOf(s) !== i);
  if (dup) return { ok: false, error: `Two awards share the slug "${dup}"` };
  try {
    const r = await writeDoc("awards", parsed.data.awards, authorOf(user), { sha: parsed.data.sha ?? undefined, message: "update awards" });
    return { ok: true, awards: r.data, sha: r.sha, commitSha: r.commitSha };
  } catch (e) {
    return fail(e);
  }
}
