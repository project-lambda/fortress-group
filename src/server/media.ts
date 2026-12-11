import "server-only";
import { cache } from "react";
import { findReferences } from "./content";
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
