"use server";
import { newsItemSchema, slugSchema, z, type NewsItem } from "@/lib/schemas";
import { authorOf, requireUser } from "@/server/auth";
import { deleteDoc, moveDoc, readDoc, writeDoc } from "@/server/content";
import type { ActionResult } from "./media";

// One file per item under content/news/<slug>.json. Only published items reach the site; a slug rename moves the file.

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });
const firstIssue = (e: z.ZodError) => e.issues[0] ? `${e.issues[0].path.join(".") || "value"}: ${e.issues[0].message}` : "Invalid input";
const path = (slug: string) => `news/${slug}` as const;

// requireUser() stays outside the try blocks: its redirect to /admin/login must propagate.

/** Create (originalSlug null), update, or rename-and-update one news item. Returns the slug it now lives under. */
export async function saveNews(input: { originalSlug: string | null; item: NewsItem }): Promise<ActionResult<{ slug: string; item: NewsItem; sha: string; commitSha: string }>> {
  const user = await requireUser();
  const parsed = z.object({ originalSlug: slugSchema.nullable(), item: newsItemSchema.extend({ title: z.string().trim().min(1, "Enter a title") }) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { originalSlug, item } = parsed.data;
  const author = authorOf(user);
  try {
    if (!originalSlug) {
      if (await readDoc(path(item.slug))) return { ok: false, error: `A news item with the slug "${item.slug}" already exists` };
      const r = await writeDoc(path(item.slug), item, author, { message: `create news item ${item.slug}` });
      return { ok: true, slug: item.slug, item: r.data, sha: r.sha, commitSha: r.commitSha };
    }
    if (originalSlug === item.slug) {
      const existing = await readDoc(path(originalSlug));
      if (!existing) return { ok: false, error: `News item "${originalSlug}" no longer exists` };
      const r = await writeDoc(path(item.slug), item, author, { sha: existing.sha, message: `update news item ${item.slug}` });
      return { ok: true, slug: item.slug, item: r.data, sha: r.sha, commitSha: r.commitSha };
    }
    // Renamed: moveDoc writes the current data under the new slug and removes the old file; then save any other edits.
    const moved = await moveDoc("news", originalSlug, item.slug, author);
    if (JSON.stringify(moved.data) === JSON.stringify(item)) return { ok: true, slug: item.slug, item: moved.data, sha: moved.sha, commitSha: moved.commitSha };
    const r = await writeDoc(path(item.slug), item, author, { sha: moved.sha, message: `update news item ${item.slug}` });
    return { ok: true, slug: item.slug, item: r.data, sha: r.sha, commitSha: r.commitSha };
  } catch (e) {
    return fail(e);
  }
}

/** Remove one news item (one commit). */
export async function deleteNews(input: { slug: string }): Promise<ActionResult<{ commitSha: string }>> {
  const user = await requireUser();
  const slug = slugSchema.safeParse(input?.slug);
  if (!slug.success) return { ok: false, error: "Invalid slug" };
  try {
    const existing = await readDoc(path(slug.data));
    if (!existing) return { ok: false, error: `News item "${slug.data}" no longer exists` };
    const r = await deleteDoc(path(slug.data), authorOf(user), { sha: existing.sha, message: `delete news item ${existing.data.title}` });
    return { ok: true, commitSha: r.commitSha };
  } catch (e) {
    return fail(e);
  }
}
