"use server";
import { refresh } from "next/cache";
import { authorOf, requireUser } from "@/server/auth";
import { deleteImage as removeImage, imageUsages, listImages as listLibrary, renameImage as moveImage, uploadImage as commitImage, type ImageEntry, type ImageUsage } from "@/server/media";

/** Failure shape shared by every back-office action: `code` lets the UI react (reload on conflict), `fields` maps form errors. */
export type ActionFailure = { ok: false; error: string; code?: "conflict" | "in-use" | "not-found" | "invalid"; fields?: Record<string, string> };
export type ActionResult<T> = ({ ok: true } & T) | ActionFailure;

const fail = (e: unknown): ActionFailure => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });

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
  if (!input || typeof input.name !== "string" || typeof input.base64 !== "string") return { ok: false, error: "Invalid upload", code: "invalid" };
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

/** Rename an image; every content reference is rewritten in the same commit. Refreshes the media page. */
export async function renameImage(name: string, newName: string): Promise<ActionResult<{ image: ImageEntry; rewritten: ImageUsage[] }>> {
  const user = await requireUser();
  if (typeof name !== "string" || typeof newName !== "string" || !newName.trim()) return { ok: false, error: "Enter a new file name", code: "invalid" };
  try {
    const r = await moveImage(name, newName, authorOf(user));
    refresh();
    return { ok: true, image: r.image, rewritten: r.rewritten };
  } catch (e) {
    return fail(e);
  }
}

/** Delete an unused image. Refused (code "in-use") while any document still references it. */
export async function deleteImage(name: string): Promise<ActionResult<{ name: string }>> {
  const user = await requireUser();
  if (typeof name !== "string" || !name) return { ok: false, error: "No image given", code: "invalid" };
  try {
    const used = await imageUsages(name);
    if (used.length) return { ok: false, code: "in-use", error: `${name} is still used by ${used.join(", ")}` };
    await removeImage(name, authorOf(user));
    refresh();
    return { ok: true, name };
  } catch (e) {
    return fail(e);
  }
}
