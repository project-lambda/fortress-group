"use server";
import { authorOf, requireUser } from "@/server/auth";
import { ContentError, assertSlug, deleteDoc, findReferences, readDoc, writeDoc } from "@/server/content";
import { concernPageSchema, concernsSchema, type Concern, type ConcernPage } from "@/lib/schemas";

export interface FieldIssue {
  path: string;
  message: string;
}
export type SaveResult<T> = { ok: true; sha: string; commitSha: string; data: T } | { ok: false; error: string; issues?: FieldIssue[] };
export type ActionResult<T> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof ContentError || e instanceof Error ? e.message : "Something went wrong" });
const issuesOf = (issues: { path: PropertyKey[]; message: string }[]): FieldIssue[] => issues.map((i) => ({ path: i.path.map(String).join("."), message: i.message }));
const badSha = { ok: false as const, error: "Missing document version; reload the page and try again." };

// requireUser() stays outside the try blocks: its redirect to /admin/login must propagate, not become an error result.

/** Validate and commit content/concerns.json: the logo strip under Awards on the home page. */
export async function saveConcerns(input: unknown, sha: string): Promise<SaveResult<Concern[]>> {
  const user = await requireUser();
  if (typeof sha !== "string" || !sha) return badSha;
  const parsed = concernsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some logos need attention.", issues: issuesOf(parsed.error.issues) };
  const slugs = new Set<string>();
  for (const [i, c] of parsed.data.entries()) {
    if (slugs.has(c.slug)) return { ok: false, error: `Two logos share the slug "${c.slug}".`, issues: [{ path: `${i}.slug`, message: "Already used by another logo" }] };
    slugs.add(c.slug);
  }
  try {
    const r = await writeDoc("concerns", parsed.data, authorOf(user), { sha, message: "update concerns logo strip" });
    return { ok: true, sha: r.sha, commitSha: r.commitSha, data: r.data };
  } catch (e) {
    return fail(e);
  }
}

/** Update content/concern-pages/<slug>.json. The slug cannot change here. */
export async function saveConcernPage(slug: string, input: unknown, sha: string): Promise<SaveResult<ConcernPage>> {
  const user = await requireUser();
  if (typeof sha !== "string" || !sha) return badSha;
  const parsed = concernPageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some fields need attention.", issues: issuesOf(parsed.error.issues) };
  if (parsed.data.slug !== slug) return { ok: false, error: "The slug of an existing concern page cannot be changed.", issues: [{ path: "slug", message: "Cannot change" }] };
  try {
    assertSlug(slug);
    const r = await writeDoc(`concern-pages/${slug}`, parsed.data, authorOf(user), { sha, message: `update concern page ${slug}` });
    return { ok: true, sha: r.sha, commitSha: r.commitSha, data: r.data };
  } catch (e) {
    return fail(e);
  }
}

/** Create content/concern-pages/<slug>.json; refuses when the slug exists. */
export async function createConcernPage(input: unknown): Promise<SaveResult<ConcernPage>> {
  const user = await requireUser();
  const parsed = concernPageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some fields need attention.", issues: issuesOf(parsed.error.issues) };
  try {
    const path = `concern-pages/${parsed.data.slug}` as const;
    if (await readDoc(path)) return { ok: false, error: `A concern page with the slug "${parsed.data.slug}" already exists.`, issues: [{ path: "slug", message: "Already taken" }] };
    const r = await writeDoc(path, parsed.data, authorOf(user), { message: `create concern page ${parsed.data.slug}` });
    return { ok: true, sha: r.sha, commitSha: r.commitSha, data: r.data };
  } catch (e) {
    return fail(e);
  }
}

/** Content documents that link to /concerns/<slug>, so a delete can be refused with the list. */
export async function getConcernPageReferences(slug: string): Promise<ActionResult<{ references: string[] }>> {
  await requireUser();
  try {
    assertSlug(slug);
    const references = (await findReferences(`/concerns/${slug}`)).filter((p) => p !== `concern-pages/${slug}`);
    return { ok: true, references };
  } catch (e) {
    return fail(e);
  }
}

/** Delete content/concern-pages/<slug>.json; refused while other content links to /concerns/<slug>. */
export async function deleteConcernPage(slug: string, sha: string): Promise<ActionResult<{ commitSha: string; references?: string[] }>> {
  const user = await requireUser();
  if (typeof sha !== "string" || !sha) return badSha;
  try {
    assertSlug(slug);
    const references = (await findReferences(`/concerns/${slug}`)).filter((p) => p !== `concern-pages/${slug}`);
    if (references.length) return { ok: false, error: `Still linked from ${references.join(", ")}. Remove those links first.` };
    const r = await deleteDoc(`concern-pages/${slug}`, authorOf(user), { sha });
    return { ok: true, commitSha: r.commitSha };
  } catch (e) {
    return fail(e);
  }
}
