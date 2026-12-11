"use server";
import { requireUser } from "@/server/auth";
import { addLeadNote as writeNote, isLeadFilter, isLeadStatus, leadsCsv, setLeadStatus, type LeadDetail, type LeadNote } from "@/server/leads";

export type ActionResult<T> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong" });

// requireUser() stays outside the try blocks: its redirect to /admin/login must propagate, not become an error result.

/** Move a lead to another status: swaps the label, closes the issue for won / lost / spam, reopens otherwise. */
export async function changeLeadStatus(number: number, status: string): Promise<ActionResult<{ lead: LeadDetail }>> {
  const user = await requireUser();
  if (!Number.isInteger(number) || number <= 0) return { ok: false, error: "Invalid lead" };
  if (!isLeadStatus(status)) return { ok: false, error: "Unknown status" };
  try {
    return { ok: true, lead: await setLeadStatus(number, status, user.name) };
  } catch (e) {
    return fail(e);
  }
}

/** Add a note (an issue comment signed with the admin's name). */
export async function addLeadNote(number: number, text: string): Promise<ActionResult<{ note: LeadNote }>> {
  const user = await requireUser();
  if (!Number.isInteger(number) || number <= 0) return { ok: false, error: "Invalid lead" };
  const body = typeof text === "string" ? text.trim() : "";
  if (!body) return { ok: false, error: "Write something first" };
  if (body.length > 5000) return { ok: false, error: "Keep a note under 5000 characters" };
  try {
    return { ok: true, note: await writeNote(number, body, user.name) };
  } catch (e) {
    return fail(e);
  }
}

/** CSV of the leads matching the current filter; the browser turns it into a download. */
export async function exportLeadsCsv(input: { status?: string; q?: string } = {}): Promise<ActionResult<{ csv: string; filename: string; count: number }>> {
  await requireUser();
  const status = typeof input.status === "string" && isLeadFilter(input.status) ? input.status : "all";
  const q = typeof input.q === "string" ? input.q.slice(0, 200) : "";
  try {
    const { csv, count } = await leadsCsv({ status, q });
    const stamp = new Date().toISOString().slice(0, 10);
    return { ok: true, csv, count, filename: `fortress-leads-${status}-${stamp}.csv` };
  } catch (e) {
    return fail(e);
  }
}
