"use server";
import { authorOf, requireUser } from "@/server/auth";
import { imageUsages, listImages as listLibrary, uploadImage as commitImage, type ImageEntry } from "@/server/media";

export type ActionResult<T> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });

// requireUser() stays outside the try blocks: its redirect to /admin/login must propagate, not become an error result.

/** The image library, for ImagePicker. */
export async function listImages(): Promise<ActionResult<{ images: ImageEntry[] }>> {
  await requireUser();
  try {
    return { ok: true, images: await listLibrary() };
  } catch (e) {
    return fail(e);
  }
}

/** Commit an image the client already resized (base64 body). */
export async function uploadImage(input: { name: string; base64: string }): Promise<ActionResult<{ image: ImageEntry }>> {
  const user = await requireUser();
  if (!input || typeof input.name !== "string" || typeof input.base64 !== "string") return { ok: false, error: "Invalid upload" };
  try {
    const image = await commitImage(input, authorOf(user));
    return { ok: true, image };
  } catch (e) {
    return fail(e);
  }
}

/** Where an image is referenced, for "used by" checks before deleting or replacing it. */
export async function getImageUsages(name: string): Promise<ActionResult<{ usages: string[] }>> {
  await requireUser();
  try {
    return { ok: true, usages: await imageUsages(name) };
  } catch (e) {
    return fail(e);
  }
}
