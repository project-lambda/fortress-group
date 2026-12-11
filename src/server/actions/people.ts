"use server";
import { paragraphsSchema, slugSchema, z, type Person } from "@/lib/schemas";
import { authorOf, requireUser } from "@/server/auth";
import { findReferences, readDoc, writeDoc } from "@/server/content";

// Directors and experts: one array document each (content/directors.json, content/experts.json). Every change to a
// group is one commit of its document. Slugs are unique across both groups because /team/[slug] serves either.

export type PeopleGroup = "directors" | "experts";
export type PeopleResult<T> = ({ ok: true } & T) | { ok: false; error: string; references?: string[] };

const groupSchema = z.enum(["directors", "experts"]);
const personInputSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1, "Enter a name"),
  role: z.string().trim(),
  image: z.string().min(1).nullable(),
  bio: paragraphsSchema,
});
const SINGULAR: Record<PeopleGroup, string> = { directors: "director", experts: "expert" };

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });
const firstIssue = (e: z.ZodError) => e.issues[0] ? `${e.issues[0].path.join(".") || "value"}: ${e.issues[0].message}` : "Invalid input";

/** Content paths that link to /team/<slug>, plus the chairman page when it is bound to this person. */
async function referencesTo(slug: string): Promise<string[]> {
  const [links, chairman] = await Promise.all([findReferences(`/team/${slug}`), readDoc("pages/chairman")]);
  const refs = new Set(links);
  if (chairman?.data.personSlug === slug) refs.add("pages/chairman");
  return [...refs].sort();
}

const renumber = (people: Person[]): Person[] => people.map((p, i) => ({ ...p, order: i }));

// requireUser() stays outside the try blocks: its redirect to /admin/login must propagate.

/** Where a person is linked from, for the delete confirmation. */
export async function getPersonReferences(input: { slug: string }): Promise<PeopleResult<{ references: string[] }>> {
  await requireUser();
  const slug = slugSchema.safeParse(input?.slug);
  if (!slug.success) return { ok: false, error: "Invalid slug" };
  try {
    return { ok: true, references: await referencesTo(slug.data) };
  } catch (e) {
    return fail(e);
  }
}

/** Add a person (originalSlug null) or update one, keeping its position. A slug change is refused while it is linked. */
export async function savePerson(input: {
  group: PeopleGroup;
  originalSlug: string | null;
  person: { slug: string; name: string; role: string; image: string | null; bio: string[] };
}): Promise<PeopleResult<{ people: Person[]; sha: string; commitSha: string }>> {
  const user = await requireUser();
  const parsed = z.object({ group: groupSchema, originalSlug: slugSchema.nullable(), person: personInputSchema }).safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { group, originalSlug, person } = parsed.data;
  const other: PeopleGroup = group === "directors" ? "experts" : "directors";
  try {
    const [doc, otherDoc] = await Promise.all([readDoc(group), readDoc(other)]);
    const people = (doc?.data ?? []).slice();
    const taken = people.some((p) => p.slug === person.slug && p.slug !== originalSlug) || (otherDoc?.data ?? []).some((p) => p.slug === person.slug);
    if (taken) return { ok: false, error: `The slug "${person.slug}" is already used by another person` };

    let message: string;
    if (originalSlug) {
      const i = people.findIndex((p) => p.slug === originalSlug);
      if (i === -1) return { ok: false, error: `${SINGULAR[group]} "${originalSlug}" no longer exists; reload the list` };
      if (person.slug !== originalSlug) {
        const references = await referencesTo(originalSlug);
        if (references.length) return { ok: false, error: `/team/${originalSlug} is linked from ${references.length} place${references.length === 1 ? "" : "s"}; update those first or keep the slug`, references };
      }
      people[i] = { ...people[i], ...person };
      message = `update ${SINGULAR[group]} ${person.name}`;
    } else {
      people.push({ ...person, order: people.length });
      message = `add ${SINGULAR[group]} ${person.name}`;
    }
    const r = await writeDoc(group, renumber(people), authorOf(user), { sha: doc?.sha, message });
    return { ok: true, people: r.data, sha: r.sha, commitSha: r.commitSha };
  } catch (e) {
    return fail(e);
  }
}

/** Save a new order for the whole group: `slugs` lists every person, first to last. One commit. */
export async function reorderPeople(input: { group: PeopleGroup; slugs: string[] }): Promise<PeopleResult<{ people: Person[]; sha: string; commitSha: string }>> {
  const user = await requireUser();
  const parsed = z.object({ group: groupSchema, slugs: z.array(slugSchema).min(1) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { group, slugs } = parsed.data;
  try {
    const doc = await readDoc(group);
    const people = doc?.data ?? [];
    const bySlug = new Map(people.map((p) => [p.slug, p]));
    if (slugs.length !== people.length || new Set(slugs).size !== slugs.length || slugs.some((s) => !bySlug.has(s))) {
      return { ok: false, error: "The list changed since it was loaded; reload and reorder again" };
    }
    const ordered = renumber(slugs.map((s) => bySlug.get(s)!));
    const r = await writeDoc(group, ordered, authorOf(user), { sha: doc?.sha, message: `reorder ${group}` });
    return { ok: true, people: r.data, sha: r.sha, commitSha: r.commitSha };
  } catch (e) {
    return fail(e);
  }
}

/** Remove a person. Refused, with the linking paths, while any content links to /team/<slug>. */
export async function deletePerson(input: { group: PeopleGroup; slug: string }): Promise<PeopleResult<{ people: Person[]; sha: string; commitSha: string }>> {
  const user = await requireUser();
  const parsed = z.object({ group: groupSchema, slug: slugSchema }).safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const { group, slug } = parsed.data;
  try {
    const references = await referencesTo(slug);
    if (references.length) return { ok: false, error: `/team/${slug} is still linked from ${references.join(", ")}`, references };
    const doc = await readDoc(group);
    const people = doc?.data ?? [];
    const person = people.find((p) => p.slug === slug);
    if (!person) return { ok: false, error: `${SINGULAR[group]} "${slug}" no longer exists; reload the list` };
    const r = await writeDoc(group, renumber(people.filter((p) => p.slug !== slug)), authorOf(user), { sha: doc?.sha, message: `remove ${SINGULAR[group]} ${person.name}` });
    return { ok: true, people: r.data, sha: r.sha, commitSha: r.commitSha };
  } catch (e) {
    return fail(e);
  }
}
