"use server";
import { areasSchema, slugSchema, z, type AreaDoc } from "@/lib/schemas";
import { authorOf, requireUser } from "@/server/auth";
import { readDoc, writeDoc } from "@/server/content";
import type { ActionResult } from "./media";

// content/areas.json is edited as one list. An area's `name` is the key the projects' `area` field points at, so a
// rename can carry the projects along: one extra commit per project (the Contents API has no multi-file commit).

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });
const firstIssue = (e: z.ZodError) => e.issues[0] ? `${e.issues[0].path.join(".") || "value"}: ${e.issues[0].message}` : "Invalid input";

const inputSchema = z.object({
  areas: areasSchema,
  sha: z.string().nullable(),
  /** projects whose `area` field should be set to the given (new) area name, in the same save */
  projectUpdates: z.array(z.object({ slug: slugSchema, area: z.string().min(1) })).default([]),
});

// requireUser() stays outside the try block: its redirect to /admin/login must propagate.

/** Replace the areas list, then update each listed project's `area` field. */
export async function saveAreas(input: {
  areas: AreaDoc[];
  sha: string | null;
  projectUpdates?: { slug: string; area: string }[];
}): Promise<ActionResult<{ areas: AreaDoc[]; sha: string; commitSha: string; updatedProjects: string[]; skippedProjects: string[] }>> {
  const user = await requireUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { areas, sha, projectUpdates } = parsed.data;
  const slugs = areas.map((a) => a.slug);
  const dupSlug = slugs.find((s, i) => slugs.indexOf(s) !== i);
  if (dupSlug) return { ok: false, error: `Two areas share the slug "${dupSlug}"` };
  const names = areas.map((a) => a.name.trim());
  const dupName = names.find((n, i) => names.indexOf(n) !== i);
  if (dupName) return { ok: false, error: `Two areas share the name "${dupName}"` };
  const known = new Set(names);
  const unknown = projectUpdates.find((u) => !known.has(u.area));
  if (unknown) return { ok: false, error: `"${unknown.area}" is not one of the areas being saved` };

  const author = authorOf(user);
  try {
    const r = await writeDoc("areas", areas.map((a) => ({ ...a, name: a.name.trim() })), author, { sha: sha ?? undefined, message: "update areas" });
    const updatedProjects: string[] = [];
    const skippedProjects: string[] = [];
    for (const u of projectUpdates) {
      const doc = await readDoc(`projects/${u.slug}`);
      if (!doc) {
        skippedProjects.push(u.slug);
        continue;
      }
      if (doc.data.area === u.area) continue;
      await writeDoc(`projects/${u.slug}`, { ...doc.data, area: u.area }, author, { sha: doc.sha, message: `update project ${u.slug}: area "${doc.data.area ?? ""}" → "${u.area}"` });
      updatedProjects.push(u.slug);
    }
    return { ok: true, areas: r.data, sha: r.sha, commitSha: r.commitSha, updatedProjects, skippedProjects };
  } catch (e) {
    return fail(e);
  }
}
