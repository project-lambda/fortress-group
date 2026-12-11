import "server-only";
import { cache } from "react";
import { findReferences, readAllContent, rewriteReferences, writeDocs } from "./content";
import { deleteFile, fromBase64, getTree, putFile, type Author } from "./github";

// The image library is public/images on CONTENT_REPO/CONTENT_BRANCH; the site references files as /images/<name>.

export const IMAGE_DIR = "public/images";
export const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif", "svg", "avif"] as const;
/** Server-side ceiling for one upload after the client resized it (ImagePicker caps at 2000 px, quality 0.85). */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export interface ImageEntry {
  /** file name, e.g. "fortress-elysium.jpg" */
  name: string;
  /** as stored in content: "/images/<name>" */
  src: string;
  size: number;
  sha: string;
}

export class MediaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MediaError";
  }
}

export const imageSrc = (name: string) => `/images/${name}`;
export const imageName = (src: string) => src.replace(/^\/images\//, "");

/** "Fortress Élysium (2).JPG" -> "fortress-elysium-2.jpg" */
export function kebabFileName(name: string): string {
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  let ext = (dot > 0 ? name.slice(dot + 1) : "").toLowerCase();
  if (ext === "jpeg") ext = "jpg";
  const slug = base
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "image"}${ext ? `.${ext}` : ""}`;
}

export const listImages = cache(async (): Promise<ImageEntry[]> => {
  const tree = await getTree(IMAGE_DIR);
  return tree
    .filter((e) => e.type === "blob" && !e.path.includes("/") && IMAGE_EXTENSIONS.some((x) => e.path.toLowerCase().endsWith(`.${x}`)))
    .map((e) => ({ name: e.path, src: imageSrc(e.path), size: e.size, sha: e.sha }))
    .sort((a, b) => a.name.localeCompare(b.name));
});

/**
 * Commit a new image. `base64` is the file body (a data: URL prefix is tolerated). The name is kebab-cased and, when
 * taken, suffixed -2, -3, ... so an upload never overwrites an existing file.
 */
export async function uploadImage(input: { name: string; base64: string }, author: Author): Promise<ImageEntry> {
  const clean = kebabFileName(input.name);
  const ext = clean.split(".").pop() ?? "";
  if (!IMAGE_EXTENSIONS.includes(ext as (typeof IMAGE_EXTENSIONS)[number])) throw new MediaError(`Unsupported image type ".${ext}". Use ${IMAGE_EXTENSIONS.join(", ")}.`);
  const bytes = fromBase64(input.base64.replace(/^data:[^;]+;base64,/, ""));
  if (bytes.length === 0) throw new MediaError("The uploaded file is empty");
  if (bytes.length > MAX_IMAGE_BYTES) throw new MediaError(`The image is ${(bytes.length / 1024 / 1024).toFixed(1)} MB; the limit is ${MAX_IMAGE_BYTES / 1024 / 1024} MB after resizing`);

  const taken = new Set((await listImages()).map((i) => i.name.toLowerCase()));
  let name = clean;
  for (let n = 2; taken.has(name.toLowerCase()); n++) name = clean.replace(/(\.[a-z0-9]+)$/, `-${n}$1`);

  const r = await putFile(`${IMAGE_DIR}/${name}`, bytes, `content: upload image ${name}`, author);
  return { name, src: imageSrc(name), size: bytes.length, sha: r.sha };
}

/** Content paths (e.g. "projects/fortress-elysium", "pages/about") that reference /images/<name>. */
export async function imageUsages(name: string): Promise<string[]> {
  return findReferences(imageSrc(imageName(name)));
}

/** Remove an image; refused while content still references it unless `force` is set. */
export async function deleteImage(name: string, author: Author, opts: { force?: boolean } = {}): Promise<void> {
  const file = imageName(name);
  if (!opts.force) {
    const used = await imageUsages(file);
    if (used.length) throw new MediaError(`${file} is still used by ${used.join(", ")}`);
  }
  await deleteFile(`${IMAGE_DIR}/${file}`, `content: delete image ${file}`, author);
}

// ---------------------------------------------------------------------------
// Usage map and rename (S2)

/** Where an image is referenced, described for the admin: "Project Fortress Elysium" with a link to its editor. */
export interface ImageUsage {
  /** content path, e.g. "projects/fortress-elysium" */
  path: string;
  kind: string;
  label: string;
  /** admin route that edits the document */
  href: string;
}

const DOC_LABELS: Record<string, { kind: string; label: string; href: string }> = {
  company: { kind: "Company", label: "Company details", href: "/admin/company" },
  values: { kind: "Company", label: "Values", href: "/admin/company" },
  settings: { kind: "Settings", label: "Site settings", href: "/admin/settings" },
  areas: { kind: "Areas", label: "Areas", href: "/admin/areas" },
  awards: { kind: "Awards", label: "Awards", href: "/admin/awards" },
  concerns: { kind: "Concerns", label: "Concern logos", href: "/admin/pages" },
  directors: { kind: "People", label: "Directors", href: "/admin/people" },
  experts: { kind: "People", label: "Experts", href: "/admin/people" },
};

const titleCase = (s: string) => s.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/** Human description of a content path; `data` (the parsed document) supplies the project or news title. */
export function describeContentPath(path: string, data?: unknown): ImageUsage {
  const d = (data ?? {}) as { name?: string; title?: string };
  const [head, ...rest] = path.split("/");
  const slug = rest.join("/");
  if (head === "projects" && slug) return { path, kind: "Project", label: d.name ?? d.title ?? titleCase(slug), href: `/admin/projects/${slug}` };
  if (head === "news" && slug) return { path, kind: "News", label: d.title ?? titleCase(slug), href: "/admin/news" };
  if (head === "concern-pages" && slug) return { path, kind: "Concern page", label: d.title ?? titleCase(slug), href: "/admin/pages" };
  if (head === "pages" && slug) return { path, kind: "Page", label: titleCase(slug), href: "/admin/pages" };
  const doc = DOC_LABELS[path];
  if (doc) return { path, ...doc };
  return { path, kind: "Content", label: path, href: "/admin" };
}

/**
 * Usages of every image at once, from one read of content/**: `{ "elysium.jpg": [usage, ...] }`. Images that no
 * document references are absent. One pass over the texts, not one search per image.
 */
export async function imageUsageMap(): Promise<Record<string, ImageUsage[]>> {
  const all = await readAllContent();
  const map: Record<string, ImageUsage[]> = {};
  const re = /\/images\/([^"\\\s]+)/g;
  for (const f of all) {
    let data: unknown;
    try {
      data = JSON.parse(f.text);
    } catch {
      data = undefined;
    }
    const usage = describeContentPath(f.path, data);
    const names = new Set<string>();
    for (const m of f.text.matchAll(re)) names.add(m[1]);
    for (const name of names) (map[name] ??= []).push(usage);
  }
  return map;
}

/**
 * Rename an image and rewrite every content reference to it in ONE commit: the existing blob is placed at the new
 * path, the old path is removed and each referencing document is rewritten. The new name is kebab-cased and must
 * keep the file's extension (renaming does not re-encode the image).
 */
export async function renameImage(name: string, newName: string, author: Author): Promise<{ image: ImageEntry; rewritten: ImageUsage[]; commitSha: string }> {
  const from = imageName(name);
  const images = await listImages();
  const current = images.find((i) => i.name === from);
  if (!current) throw new MediaError(`${from} is not in the image library`);

  const ext = from.split(".").pop()?.toLowerCase() ?? "";
  let to = kebabFileName(imageName(newName.trim()));
  const toExt = to.includes(".") ? to.split(".").pop()! : "";
  if (!toExt) to = `${to}.${ext}`;
  else if (toExt !== (ext === "jpeg" ? "jpg" : ext)) throw new MediaError(`Keep the .${ext} extension: renaming does not convert the image`);
  if (to === from) throw new MediaError("The new name is the same as the current one");
  if (!/^[a-z0-9][a-z0-9-]*\.[a-z0-9]+$/.test(to)) throw new MediaError(`"${to}" is not a valid file name`);
  if (images.some((i) => i.name.toLowerCase() === to.toLowerCase())) throw new MediaError(`${to} already exists in the library`);

  const docs = await rewriteReferences(imageSrc(from), imageSrc(to));
  const r = await writeDocs(docs, author, `rename image ${from} to ${to}${docs.length ? ` (${docs.length} reference${docs.length === 1 ? "" : "s"} updated)` : ""}`, {
    files: [
      { path: `${IMAGE_DIR}/${to}`, blobSha: current.sha },
      { path: `${IMAGE_DIR}/${from}`, content: null },
    ],
  });
  const rewritten = docs.map((d) => describeContentPath(d.path, d.data));
  return { image: { name: to, src: imageSrc(to), size: current.size, sha: current.sha }, rewritten, commitSha: r.commitSha };
}
