"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { projectSchema, SLUG_RE, type Project } from "@/lib/schemas";
import { authorOf, requireUser } from "@/server/auth";
import { deleteDoc, findReferences, readCollection, readDoc, rewriteReferences, writeDoc, writeDocs } from "@/server/content";
import type { ActionFailure, ActionResult } from "./media";

export type { ActionFailure, ActionResult };

const fail = (e: unknown): ActionFailure => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });
const path = (slug: string) => `projects/${slug}` as const;

/** zod issues as one message per field, for the editor. */
function fieldErrors(error: z.ZodError): ActionFailure {
  const fields: Record<string, string> = {};
  for (const i of error.issues) {
    const key = String(i.path[0] ?? "");
    if (key && !fields[key]) fields[key] = i.message;
  }
  return { ok: false, code: "invalid", error: "Some fields need attention", fields };
}

/** Next free id (max + 1) and the order that puts a project last. */
async function nextNumbers(projects: { data: Project }[]) {
  return {
    id: projects.reduce((m, p) => Math.max(m, p.data.id), 0) + 1,
    order: projects.reduce((m, p) => Math.max(m, p.data.order), 0) + 1,
  };
}

// requireUser() stays outside the try blocks: its redirect to /admin/login must propagate.

/** Create content/projects/<slug>.json. The id is assigned here (max + 1), whatever the client sent. */
export async function createProject(data: unknown): Promise<ActionResult<{ slug: string; sha: string }>> {
  const user = await requireUser();
  try {
    const all = await readCollection("projects");
    const { id } = await nextNumbers(all);
    const parsed = projectSchema.safeParse({ ...(data as object), id });
    if (!parsed.success) return fieldErrors(parsed.error);
    if (all.some((p) => p.data.slug === parsed.data.slug)) return { ok: false, code: "invalid", error: "Some fields need attention", fields: { slug: "A project with this slug already exists" } };
    const r = await writeDoc(path(parsed.data.slug), parsed.data, authorOf(user));
    return { ok: true, slug: parsed.data.slug, sha: r.sha };
  } catch (e) {
    return fail(e);
  }
}

/**
 * Save an existing project. `sha` is the blob sha the editor loaded (or the last save returned); when the file changed
 * since, nothing is written and `code` is "conflict". A changed slug moves the file and rewrites every reference to
 * /projects/<old-slug> in the same commit.
 */
export async function updateProject(input: { slug: string; sha: string; data: unknown }): Promise<ActionResult<{ slug: string; sha: string; renamed: boolean; rewritten: string[] }>> {
  const user = await requireUser();
  if (!input || typeof input.slug !== "string" || typeof input.sha !== "string") return { ok: false, error: "Invalid request", code: "invalid" };
  try {
    const current = await readDoc(path(input.slug));
    if (!current) return { ok: false, code: "not-found", error: `Project ${input.slug} no longer exists. It may have been deleted or renamed.` };
    if (current.sha !== input.sha) return { ok: false, code: "conflict", error: "This project was changed by someone else since you opened it. Reload to see the latest version; your edits are not saved." };
    const parsed = projectSchema.safeParse(input.data);
    if (!parsed.success) return fieldErrors(parsed.error);
    const data = parsed.data;
    const author = authorOf(user);

    if (data.slug === input.slug) {
      const r = await writeDoc(path(input.slug), data, author, { sha: current.sha });
      refresh();
      return { ok: true, slug: input.slug, sha: r.sha, renamed: false, rewritten: [] };
    }
    if (await readDoc(path(data.slug))) return { ok: false, code: "invalid", error: "Some fields need attention", fields: { slug: "A project with this slug already exists" } };
    const refs = await rewriteReferences(`/projects/${input.slug}`, `/projects/${data.slug}`, [path(input.slug)]);
    const r = await writeDocs([{ path: path(data.slug), data }, { path: path(input.slug), data: null }, ...refs], author, `rename project ${input.slug} to ${data.slug}${refs.length ? ` (${refs.length} reference${refs.length === 1 ? "" : "s"} updated)` : ""}`);
    // no refresh(): the editor navigates to the new slug, and the old route would now render not-found
    return { ok: true, slug: data.slug, sha: r.shas[path(data.slug)], renamed: true, rewritten: refs.map((d) => d.path) };
  } catch (e) {
    return fail(e);
  }
}

/** Inline toggle from the table. */
export async function setProjectFeatured(slug: string, featured: boolean): Promise<ActionResult<{ sha: string }>> {
  const user = await requireUser();
  if (typeof slug !== "string" || !SLUG_RE.test(slug) || typeof featured !== "boolean") return { ok: false, error: "Invalid request", code: "invalid" };
  try {
    const current = await readDoc(path(slug));
    if (!current) return { ok: false, code: "not-found", error: `Project ${slug} no longer exists` };
    const r = await writeDoc(path(slug), { ...current.data, featured }, authorOf(user), { sha: current.sha, message: `${featured ? "feature" : "unfeature"} project ${slug}` });
    refresh();
    return { ok: true, sha: r.sha };
  } catch (e) {
    return fail(e);
  }
}

/** Save the given order (first = 1) for every project in ONE commit; only files whose order changes are written. */
export async function reorderProjects(slugs: string[]): Promise<ActionResult<{ changed: number }>> {
  const user = await requireUser();
  if (!Array.isArray(slugs) || slugs.some((s) => typeof s !== "string" || !SLUG_RE.test(s))) return { ok: false, error: "Invalid request", code: "invalid" };
  try {
    const all = await readCollection("projects");
    const bySlug = new Map(all.map((p) => [p.data.slug, p.data]));
    if (slugs.length !== all.length || new Set(slugs).size !== slugs.length || slugs.some((s) => !bySlug.has(s)))
      return { ok: false, code: "conflict", error: "The project list changed since the page was loaded. Reload and try again." };
    const entries = slugs.flatMap((slug, i) => {
      const p = bySlug.get(slug)!;
      return p.order === i + 1 ? [] : [{ path: path(slug), data: { ...p, order: i + 1 } }];
    });
    if (entries.length) await writeDocs(entries, authorOf(user), `reorder projects (${entries.length} moved)`);
    refresh();
    return { ok: true, changed: entries.length };
  } catch (e) {
    return fail(e);
  }
}

/** Copy a project to "<slug>-copy" (or -copy-2, ...) with featured off, a fresh id and the last order. */
export async function duplicateProject(slug: string): Promise<ActionResult<{ slug: string }>> {
  const user = await requireUser();
  if (typeof slug !== "string" || !SLUG_RE.test(slug)) return { ok: false, error: "Invalid request", code: "invalid" };
  try {
    const all = await readCollection("projects");
    const source = all.find((p) => p.data.slug === slug);
    if (!source) return { ok: false, code: "not-found", error: `Project ${slug} no longer exists` };
    const taken = new Set(all.map((p) => p.data.slug));
    let copy = `${slug}-copy`;
    for (let n = 2; taken.has(copy); n++) copy = `${slug}-copy-${n}`;
    const { id, order } = await nextNumbers(all);
    const data: Project = { ...source.data, slug: copy, id, order, featured: false, name: `${source.data.name} (copy)` };
    await writeDoc(path(copy), data, authorOf(user), { message: `duplicate project ${slug} as ${copy}` });
    return { ok: true, slug: copy };
  } catch (e) {
    return fail(e);
  }
}

/** For the delete confirmation: the project's name and which of its images no other document uses (they are kept). */
export async function projectDeleteImpact(slug: string): Promise<ActionResult<{ name: string; images: string[]; unusedImages: string[] }>> {
  await requireUser();
  if (typeof slug !== "string" || !SLUG_RE.test(slug)) return { ok: false, error: "Invalid request", code: "invalid" };
  try {
    const doc = await readDoc(path(slug));
    if (!doc) return { ok: false, code: "not-found", error: `Project ${slug} no longer exists` };
    const images = Array.from(new Set([doc.data.image, ...doc.data.gallery].filter((s): s is string => !!s && s.startsWith("/images/"))));
    const unused: string[] = [];
    for (const src of images) {
      const refs = (await findReferences(src)).filter((p) => p !== path(slug));
      if (refs.length === 0) unused.push(src);
    }
    return { ok: true, name: doc.data.name, images, unusedImages: unused };
  } catch (e) {
    return fail(e);
  }
}

/** Remove content/projects/<slug>.json. Images stay in the library. */
export async function deleteProject(slug: string): Promise<ActionResult<{ slug: string }>> {
  const user = await requireUser();
  if (typeof slug !== "string" || !SLUG_RE.test(slug)) return { ok: false, error: "Invalid request", code: "invalid" };
  try {
    const doc = await readDoc(path(slug));
    if (!doc) return { ok: false, code: "not-found", error: `Project ${slug} no longer exists` };
    await deleteDoc(path(slug), authorOf(user), { sha: doc.sha });
    // no refresh(): the editor navigates to the list, and this route would now render not-found
    return { ok: true, slug };
  } catch (e) {
    return fail(e);
  }
}
