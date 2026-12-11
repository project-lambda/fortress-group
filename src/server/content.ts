import "server-only";
import { cache } from "react";
import type { z } from "zod";
import { COLLECTIONS, DOCS, SLUG_RE, type CollectionName, type DocName } from "@/lib/schemas";
import { commitFiles, deleteFile, getFile, getTree, putFile, type Author, type CommitFile } from "./github";

// Typed access to the content/ layout (docs/back-office-plan.md section 4) on CONTENT_REPO/CONTENT_BRANCH.
// Paths are content-relative without ".json": "company", "pages/story", "projects/fortress-elysium".

export type ContentPath = DocName | `${CollectionName}/${string}`;
export type DocData<N extends DocName> = z.infer<(typeof DOCS)[N]>;
export type ItemData<C extends CollectionName> = z.infer<(typeof COLLECTIONS)[C]>;
export type DataFor<P extends string> = P extends `${infer C extends CollectionName}/${string}` ? ItemData<C> : P extends DocName ? DocData<P> : never;

export interface Doc<T> {
  path: string;
  data: T;
  sha: string;
}

export class ContentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContentError";
  }
}

export function isCollection(name: string): name is CollectionName {
  return name in COLLECTIONS;
}

export function assertSlug(slug: string): void {
  if (!SLUG_RE.test(slug)) throw new ContentError(`"${slug}" is not a valid slug: use lowercase letters, numbers and single hyphens`);
}

/** Splits "projects/x" into its collection and slug; null for a single document. */
export function parsePath(path: string): { collection: CollectionName; slug: string } | null {
  const i = path.indexOf("/");
  if (i === -1) return null;
  const collection = path.slice(0, i);
  if (!isCollection(collection)) return null;
  return { collection, slug: path.slice(i + 1) };
}

function schemaFor(path: string): z.ZodType {
  const item = parsePath(path);
  if (item) {
    assertSlug(item.slug);
    return COLLECTIONS[item.collection];
  }
  if (path in DOCS) return DOCS[path as DocName];
  throw new ContentError(`Unknown content path "${path}"`);
}

export const filePath = (path: string) => `content/${path}.json`;
export const itemPath = (collection: CollectionName, slug: string) => `${collection}/${slug}` as const;

const SINGULAR: Record<CollectionName, string> = { projects: "project", news: "news item", "concern-pages": "concern page" };
function describe(path: string) {
  const item = parsePath(path);
  return item ? `${SINGULAR[item.collection]} ${item.slug}` : path.replace("pages/", "page ");
}

function parseJson(path: string, text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new ContentError(`content/${path}.json is not valid JSON: ${(e as Error).message}`);
  }
}

const cachedFile = cache((path: string) => getFile(path));
const cachedTree = cache((path: string) => getTree(path));

/** Read and validate one document. Null when it does not exist. */
export async function readDoc<P extends ContentPath>(path: P): Promise<Doc<DataFor<P>> | null> {
  const schema = schemaFor(path);
  const f = await cachedFile(filePath(path));
  if (!f) return null;
  const parsed = schema.safeParse(parseJson(path, f.content));
  if (!parsed.success) throw new ContentError(`content/${path}.json does not match its schema: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
  return { path, data: parsed.data as DataFor<P>, sha: f.sha };
}

/** Slugs (and blob shas/sizes) of a collection, from one tree call. */
export async function listCollection(collection: CollectionName): Promise<{ slug: string; sha: string; size: number }[]> {
  const tree = await cachedTree(`content/${collection}`);
  return tree
    .filter((e) => e.type === "blob" && e.path.endsWith(".json") && !e.path.includes("/"))
    .map((e) => ({ slug: e.path.slice(0, -5), sha: e.sha, size: e.size }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

/** Every document of a collection, validated, in the order the site generator uses (order, then newest first). */
export async function readCollection<C extends CollectionName>(collection: C): Promise<Doc<ItemData<C>>[]> {
  const entries = await listCollection(collection);
  const docs = await Promise.all(entries.map((e) => readDoc(itemPath(collection, e.slug) as ContentPath)));
  const sortKey = (d: Doc<unknown>) => d.data as { order?: number; date?: string; slug: string };
  return (docs.filter(Boolean) as Doc<ItemData<C>>[]).sort((a, b) => {
    const x = sortKey(a), y = sortKey(b);
    return (x.order ?? Infinity) - (y.order ?? Infinity) || (y.date ?? "").localeCompare(x.date ?? "") || x.slug.localeCompare(y.slug);
  });
}

/**
 * Validate and write one document as a `content:` commit. Pass `sha` from readDoc when updating (stale shas are
 * retried once by putFile); omit it to create. Returns the new blob sha.
 */
export async function writeDoc<P extends ContentPath>(
  path: P,
  data: DataFor<P>,
  author: Author,
  opts: { sha?: string; message?: string } = {},
): Promise<{ sha: string; commitSha: string; data: DataFor<P> }> {
  const schema = schemaFor(path);
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new ContentError(`Invalid ${describe(path)}: ${parsed.error.issues.map((i) => `${i.path.join(".") || "value"}: ${i.message}`).join("; ")}`);
  const item = parsePath(path);
  if (item && (parsed.data as { slug?: string }).slug !== item.slug) throw new ContentError(`The document's slug must be "${item.slug}" to be stored at content/${path}.json`);
  const message = `content: ${opts.message ?? `${opts.sha ? "update" : "create"} ${describe(path)}`}`;
  const r = await putFile(filePath(path), JSON.stringify(parsed.data, null, 2) + "\n", message, author, { sha: opts.sha });
  return { ...r, data: parsed.data as DataFor<P> };
}

/** Delete one collection document as a `content:` commit. */
export async function deleteDoc(path: `${CollectionName}/${string}`, author: Author, opts: { sha?: string; message?: string } = {}): Promise<{ commitSha: string }> {
  const item = parsePath(path);
  if (!item) throw new ContentError(`Only collection documents can be deleted, not "${path}"`);
  assertSlug(item.slug);
  return deleteFile(filePath(path), `content: ${opts.message ?? `delete ${describe(path)}`}`, author, { sha: opts.sha });
}

/**
 * Rename a collection document: writes it under the new slug (with `slug` updated), then deletes the old file.
 * Two commits, because the Contents API has no atomic move. Callers rewrite any references themselves.
 */
export async function moveDoc<C extends CollectionName>(
  collection: C,
  fromSlug: string,
  toSlug: string,
  author: Author,
  opts: { message?: string } = {},
): Promise<{ sha: string; commitSha: string; data: ItemData<C> }> {
  assertSlug(fromSlug);
  assertSlug(toSlug);
  if (fromSlug === toSlug) throw new ContentError("The new slug is the same as the current one");
  const from = itemPath(collection, fromSlug) as ContentPath;
  const to = itemPath(collection, toSlug) as ContentPath;
  const existing = await readDoc(from);
  if (!existing) throw new ContentError(`${describe(from)} does not exist`);
  if (await readDoc(to)) throw new ContentError(`${describe(to)} already exists`);
  const message = opts.message ?? `rename ${SINGULAR[collection]} ${fromSlug} to ${toSlug}`;
  const data = { ...(existing.data as object), slug: toSlug } as DataFor<typeof to>;
  const written = await writeDoc(to, data, author, { message });
  await deleteFile(filePath(from), `content: ${message} (remove old file)`, author, { sha: existing.sha });
  return written as { sha: string; commitSha: string; data: ItemData<C> };
}

/** Every content/**.json as text, memoised per request. Used for reference checks such as image usages. */
export const readAllContent = cache(async (): Promise<{ path: string; text: string }[]> => {
  const tree = await getTree("content");
  const files = tree.filter((e) => e.type === "blob" && e.path.endsWith(".json"));
  const texts = await Promise.all(files.map((f) => getFile(`content/${f.path}`)));
  return files.map((f, i) => ({ path: f.path.slice(0, -5), text: texts[i]?.content ?? "" }));
});

/** Content paths whose JSON contains the given string (e.g. "/images/x.jpg" or a project slug). */
export async function findReferences(needle: string): Promise<string[]> {
  const all = await readAllContent();
  return all.filter((f) => f.text.includes(JSON.stringify(needle).slice(1, -1))).map((f) => f.path);
}

// ---------------------------------------------------------------------------
// Several documents in one commit (plan section 9: renaming rewrites references; reordering touches every file)

/** One document to write (`data` is validated against the path's schema) or, with `data: null`, to delete. */
export interface DocWrite {
  path: ContentPath;
  data: unknown;
}

/** Validate a document and return the file as it will be committed. */
export function serializeDoc(path: ContentPath, data: unknown): { path: string; content: string } {
  const schema = schemaFor(path);
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new ContentError(`Invalid ${describe(path)}: ${parsed.error.issues.map((i) => `${i.path.join(".") || "value"}: ${i.message}`).join("; ")}`);
  const item = parsePath(path);
  if (item && (parsed.data as { slug?: string }).slug !== item.slug) throw new ContentError(`The document's slug must be "${item.slug}" to be stored at content/${path}.json`);
  return { path: filePath(path), content: JSON.stringify(parsed.data, null, 2) + "\n" };
}

/**
 * Write (and delete) several documents as ONE `content:` commit through the Git Data API. Every entry is validated
 * first, so nothing is committed when one of them is invalid. `opts.files` adds non-content files (an image move)
 * to the same commit. Returns the new blob sha of every written content path, keyed like `entries[].path`.
 */
export async function writeDocs(entries: DocWrite[], author: Author, message: string, opts: { files?: CommitFile[] } = {}): Promise<{ commitSha: string; shas: Record<string, string> }> {
  const files: CommitFile[] = entries.map((e) => (e.data === null ? { path: filePath(e.path), content: null } : serializeDoc(e.path, e.data)));
  const r = await commitFiles([...files, ...(opts.files ?? [])], `content: ${message}`, author);
  const shas: Record<string, string> = {};
  for (const e of entries) if (e.data !== null) shas[e.path] = r.shas[filePath(e.path)];
  return { commitSha: r.commitSha, shas };
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Every content document that references `from` (a path such as "/images/old.jpg" or "/projects/old-slug"),
 * with the reference replaced by `to`, ready for writeDocs. A match must not continue with a slug character, so
 * "/projects/iris" leaves "/projects/iris-two" alone. `exclude` skips paths the caller rewrites itself.
 */
export async function rewriteReferences(from: string, to: string, exclude: string[] = []): Promise<DocWrite[]> {
  const re = new RegExp(escapeRe(JSON.stringify(from).slice(1, -1)) + "(?![a-z0-9-])", "g");
  const all = await readAllContent();
  const out: DocWrite[] = [];
  for (const f of all) {
    if (exclude.includes(f.path) || !re.test(f.text)) continue;
    const text = f.text.replace(re, JSON.stringify(to).slice(1, -1));
    out.push({ path: f.path as ContentPath, data: parseJson(f.path, text) });
  }
  return out;
}
