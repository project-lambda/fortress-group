"use server";
import { requireUser } from "@/server/auth";
import { getLatestRun, startPublish, type PublishRun } from "@/server/publish";

export type ActionResult<T> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });

// requireUser() stays outside the try blocks: its redirect to /admin/login must propagate, not become an error result.

/** Dispatch the deploy workflow of the apps repo. */
export async function publishSite(): Promise<ActionResult<{ dispatchedAt: string; run: PublishRun | null }>> {
  await requireUser();
  try {
    return { ok: true, ...(await startPublish()) };
  } catch (e) {
    return fail(e);
  }
}

/** The newest run of the deploy workflow, for the 5-second poll after Publish. */
export async function pollPublish(): Promise<ActionResult<{ latest: PublishRun | null }>> {
  await requireUser();
  try {
    return { ok: true, latest: await getLatestRun() };
  } catch (e) {
    return fail(e);
  }
}
