import { NextResponse } from "next/server";
import { honeypotTripped, leadIssueBody, leadIssueTitle, leadToText, sourceLabel, validateLead, type StoredLead } from "@/lib/lead";
import { createIssue, ensureLabels } from "@/server/github";

// POST /api/lead: the enquiry form on the public site (GitHub Pages) posts here cross-origin; the lead becomes an
// issue in the private back-office repo (labels "new" and "source:<source>") and, when Resend is configured, an e-mail.
// Protection: honeypot fields (dropped silently with 200), a 16 KB body limit, 5 submissions per IP per 10 minutes.
// The inbox must never cost a lead: when GitHub fails the visitor still gets 200 and the lead is logged.

const MAX_BODY_BYTES = 16 * 1024;
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

// The static GitHub Pages build at emroze.dev posts here cross-origin.
const ALLOWED_ORIGINS = ["https://emroze.dev", "http://localhost:3000", "http://127.0.0.1:3000"];
function cors(req: Request) {
  const origin = req.headers.get("origin") ?? "";
  const h: Record<string, string> = { Vary: "Origin" };
  if (ALLOWED_ORIGINS.includes(origin)) {
    h["Access-Control-Allow-Origin"] = origin;
    h["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    h["Access-Control-Allow-Headers"] = "Content-Type";
    h["Access-Control-Max-Age"] = "86400";
  }
  return h;
}
export function OPTIONS(req: Request) {
  return new Response(null, { status: 204, headers: cors(req) });
}

function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/** True when this IP has already sent MAX_PER_WINDOW submissions in the window. Old entries are pruned as we go. */
function throttled(ip: string): { limited: boolean; retryInMin: number } {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, arr] of hits) if (arr.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (arr.length >= MAX_PER_WINDOW) {
    hits.set(ip, arr);
    return { limited: true, retryInMin: Math.max(1, Math.ceil((arr[0] + WINDOW_MS - now) / 60_000)) };
  }
  arr.push(now);
  hits.set(ip, arr);
  return { limited: false, retryInMin: 0 };
}

async function sendEmail(subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.LEAD_TO_EMAIL;
  const from = process.env.LEAD_FROM_EMAIL ?? "Fortress Website <onboarding@resend.dev>";
  if (!key || !to) return { delivered: false as const };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: to.split(",").map((s) => s.trim()), subject, text }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
  return { delivered: true as const };
}

async function storeLead(lead: StoredLead): Promise<number | null> {
  const labels = ["new", sourceLabel(lead.source)];
  await ensureLabels([{ name: labels[1], color: "c5def5", description: "Where the lead came from" }]).catch(() => {});
  const issue = await createIssue(leadIssueTitle(lead), leadIssueBody(lead), labels);
  return issue.number;
}

export async function POST(req: Request) {
  const headers = cors(req);
  const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers });

  const { limited, retryInMin } = throttled(clientIp(req));
  if (limited) return json({ ok: false, error: `Too many messages from your connection. Please try again in ${retryInMin} minute${retryInMin === 1 ? "" : "s"}, or call us.` }, 429);

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return json({ ok: false, error: "Your message is too long. Please shorten it." }, 413);
  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return json({ ok: false, error: "Invalid request" }, 400);
  }
  if (raw.length > MAX_BODY_BYTES) return json({ ok: false, error: "Your message is too long. Please shorten it." }, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: "Invalid JSON" }, 400);
  }

  // A filled honeypot gets the same answer as a real lead and goes nowhere.
  if (honeypotTripped(body)) return json({ ok: true, delivered: false, queued: false });

  const v = validateLead(body);
  if (!v.ok) return json({ ok: false, error: v.error }, 400);

  const lead: StoredLead = {
    ...v.lead,
    receivedAt: new Date().toISOString(),
    pageUrl: req.headers.get("referer")?.slice(0, 500) || undefined,
    userAgent: req.headers.get("user-agent")?.slice(0, 300) || undefined,
  };

  let queued = false;
  let issue: number | null = null;
  try {
    issue = await storeLead(lead);
    queued = issue !== null;
  } catch (e) {
    console.error("[lead] could not create the issue", e instanceof Error ? e.message : e);
  }

  let delivered = false;
  try {
    const subject = lead.project ? `Enquiry: ${lead.project} — ${lead.name}` : `Website enquiry — ${lead.name}`;
    delivered = (await sendEmail(subject, leadToText(lead))).delivered;
  } catch (e) {
    console.error("[lead] e-mail failed", e instanceof Error ? e.message : e);
  }

  if (!queued) console.log(`[lead] NOT stored in ${issue === null ? "the inbox" : "GitHub"}; copy of the lead:\n${leadToText(lead)}`);
  return json({ ok: true, delivered, queued, issue });
}
