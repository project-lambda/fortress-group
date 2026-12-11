// Lead helpers shared by the public form (LeadForm), the /api/lead route and the back office.
// Nothing here may import from src/server: this file ships in the static export.

export interface Lead {
  name: string;
  phone: string;
  email?: string;
  project?: string;
  message?: string;
  source: string;
}

/** What the API stores in the issue: the lead plus request context. */
export interface StoredLead extends Lead {
  /** ISO 8601, UTC */
  receivedAt: string;
  pageUrl?: string;
  userAgent?: string;
}

export const DHAKA_TZ = "Asia/Dhaka";

/** Hidden fields a human never fills in. Bots that fill every input trip them. */
export const HONEYPOT_FIELDS = ["website", "company"] as const;

export function honeypotTripped(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const b = body as Record<string, unknown>;
  return HONEYPOT_FIELDS.some((k) => typeof b[k] === "string" && (b[k] as string).trim() !== "");
}

export function validateLead(body: unknown): { ok: true; lead: Lead } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Invalid payload" };
  const b = body as Record<string, unknown>;
  const str = (k: string, max = 500) => (typeof b[k] === "string" ? (b[k] as string).trim().slice(0, max) : "");
  const name = str("name", 120);
  const phone = str("phone", 40);
  const email = str("email", 160);
  if (name.length < 2) return { ok: false, error: "Please enter your name" };
  if (!/^[+\d][\d\s\-()]{6,}$/.test(phone)) return { ok: false, error: "Please enter a valid phone number" };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Please enter a valid email" };
  return { ok: true, lead: { name, phone, email: email || undefined, project: str("project", 160) || undefined, message: str("message", 2000) || undefined, source: str("source", 200) || "website" } };
}

export function leadToText(l: Lead & Partial<StoredLead>) {
  return [
    `New enquiry from fortressgroup website`,
    ``,
    `Name: ${l.name}`,
    `Phone: ${l.phone}`,
    l.email ? `Email: ${l.email}` : null,
    l.project ? `Project: ${l.project}` : null,
    l.message ? `Message: ${l.message}` : null,
    ``,
    `Source: ${l.source}`,
    l.pageUrl ? `Page: ${l.pageUrl}` : null,
    l.receivedAt ? `Received: ${formatDhaka(l.receivedAt)}` : null,
  ].filter((x) => x !== null).join("\n");
}

/** WhatsApp chat from a visitor to Fortress Group (public form). */
export function whatsappUrl(l: Partial<Lead>, number = "8801404040171") {
  const text = [
    `Hello Fortress Group, I'm ${l.name ?? ""}.`,
    l.project ? `I'm interested in ${l.project}.` : `I'd like to know more about your projects.`,
    l.message ?? "",
    l.phone ? `My number: ${l.phone}` : "",
  ].filter(Boolean).join(" ");
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/**
 * A phone number as wa.me wants it: digits only with the country code. Bangladeshi local numbers
 * (01XXXXXXXXX, or 1XXXXXXXXX without the leading zero) get 880; anything else is used as typed.
 * Null when there are not enough digits to be a number.
 */
export function whatsappNumber(phone: string): string | null {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (/^01\d{9}$/.test(digits)) digits = "88" + digits;
  else if (/^1\d{9}$/.test(digits)) digits = "880" + digits;
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}

/** WhatsApp chat from the back office to the lead's own number, opening with a short greeting. */
export function whatsappToLead(l: Pick<Lead, "name" | "phone" | "project">): string | null {
  const number = whatsappNumber(l.phone);
  if (!number) return null;
  const first = l.name.trim().split(/\s+/)[0] || l.name;
  const text = l.project
    ? `Hello ${first}, this is Fortress Group. Thank you for your interest in ${l.project}. When would be a good time to talk?`
    : `Hello ${first}, this is Fortress Group. Thank you for your enquiry. When would be a good time to talk?`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/** "11 Dec 2026, 21:30 (Dhaka)" — the same string on the server and in every browser. */
export function formatDhaka(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const s = new Intl.DateTimeFormat("en-GB", { timeZone: DHAKA_TZ, day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
  return `${s} (Dhaka)`;
}

// ---------------------------------------------------------------------------
// Issue representation: "Lead: <name> — <project|General>", a markdown table and a ```json block for machines

export const LEAD_JSON_MARKER = "fg-lead";

export function leadIssueTitle(l: Lead): string {
  return `Lead: ${l.name} — ${l.project?.trim() || "General"}`;
}

const cell = (v: string | undefined) => (v ? v.replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>") : "—");

export function leadIssueBody(l: StoredLead): string {
  const rows: [string, string | undefined][] = [
    ["Name", l.name],
    ["Phone", l.phone],
    ["E-mail", l.email],
    ["Project", l.project],
    ["Source", l.source],
    ["Message", l.message],
    ["Page URL", l.pageUrl],
    ["User agent", l.userAgent],
    ["Received at", formatDhaka(l.receivedAt)],
  ];
  return [
    `New enquiry from the website.`,
    ``,
    `| Field | Value |`,
    `| --- | --- |`,
    ...rows.map(([k, v]) => `| ${k} | ${cell(v)} |`),
    ``,
    `<!-- ${LEAD_JSON_MARKER} -->`,
    "```json",
    JSON.stringify(l, null, 2),
    "```",
  ].join("\n");
}

const TABLE_KEYS: Record<string, keyof StoredLead> = {
  name: "name",
  phone: "phone",
  "e-mail": "email",
  email: "email",
  project: "project",
  source: "source",
  message: "message",
  "page url": "pageUrl",
  "user agent": "userAgent",
};

/** Fields of a lead from its issue body: the json block first, the markdown table as a fallback. */
export function parseLeadIssue(body: string | null | undefined): StoredLead | null {
  if (!body) return null;
  const json = /```json\s*\n([\s\S]*?)\n```/.exec(body);
  if (json) {
    try {
      const o = JSON.parse(json[1]) as Partial<StoredLead>;
      if (typeof o.name === "string" && typeof o.phone === "string") {
        return {
          name: o.name,
          phone: o.phone,
          email: o.email || undefined,
          project: o.project || undefined,
          message: o.message || undefined,
          source: o.source || "website",
          receivedAt: typeof o.receivedAt === "string" ? o.receivedAt : "",
          pageUrl: o.pageUrl || undefined,
          userAgent: o.userAgent || undefined,
        };
      }
    } catch {
      /* fall through to the table */
    }
  }
  const out: Partial<StoredLead> = {};
  for (const line of body.split("\n")) {
    const m = /^\|\s*([^|]+?)\s*\|\s*(.*?)\s*\|\s*$/.exec(line);
    if (!m) continue;
    const key = TABLE_KEYS[m[1].toLowerCase()];
    if (!key) continue;
    const v = m[2] === "—" ? "" : m[2].replace(/<br>/g, "\n").replace(/\\\|/g, "|");
    if (v) out[key] = v;
  }
  if (!out.name || !out.phone) return null;
  return { name: out.name, phone: out.phone, email: out.email, project: out.project, message: out.message, source: out.source ?? "website", receivedAt: out.receivedAt ?? "", pageUrl: out.pageUrl, userAgent: out.userAgent };
}

/** GitHub label for where a lead came from: "source:contact-page". */
export function sourceLabel(source: string): string {
  const slug = source.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "website";
  return `source:${slug}`;
}

// ---------------------------------------------------------------------------
// CSV export

const csvCell = (v: unknown) => {
  const s = v === undefined || v === null ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(header: string[], rows: unknown[][]): string {
  return "﻿" + [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
