"use client";
import { ExternalLink, Mail, MessageCircle, Phone, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatDhaka, whatsappToLead } from "@/lib/lead";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/schemas/lead";
import { addLeadNote, changeLeadStatus } from "@/server/actions/leads";
import type { LeadDetail, LeadNote } from "@/server/leads";
import TimeAgo from "@/components/admin/activity/TimeAgo";
import { Button, Card, Field, PageHeader, Select, StatusBadge, Textarea, statusLabel, useToast } from "@/components/admin/ui";

const CLOSES: LeadStatus[] = ["won", "lost", "spam"];

export default function LeadDetailView({ initial }: { initial: LeadDetail }) {
  const router = useRouter();
  const toast = useToast();
  const [lead, setLead] = useState(initial);
  const [statusPending, startStatus] = useTransition();
  const [notePending, startNote] = useTransition();
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);

  const wa = lead.phone ? whatsappToLead(lead) : null;
  const tel = lead.phone ? `tel:${lead.phone.replace(/[^\d+]/g, "")}` : null;

  function setStatus(next: string) {
    if (next === lead.status) return;
    startStatus(async () => {
      const r = await changeLeadStatus(lead.number, next);
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      setLead(r.lead);
      toast.success(`Marked as ${statusLabel(r.lead.status).toLowerCase()}${CLOSES.includes(r.lead.status) ? " and closed" : ""}`);
      router.refresh();
    });
  }

  function submitNote(e: React.FormEvent) {
    e.preventDefault();
    setNoteError(null);
    const text = note.trim();
    if (!text) {
      setNoteError("Write something first");
      return;
    }
    startNote(async () => {
      const r = await addLeadNote(lead.number, text);
      if (!r.ok) {
        setNoteError(r.error);
        return;
      }
      setLead((l) => ({ ...l, notes: l.notes + 1, noteList: [...l.noteList, r.note] }));
      setNote("");
      toast.success("Note added");
      router.refresh();
    });
  }

  const fields: [string, React.ReactNode][] = [
    ["Phone", tel ? <a href={tel} className="text-brand hover:underline">{lead.phone}</a> : "—"],
    ["E-mail", lead.email ? <a href={`mailto:${lead.email}`} className="text-brand hover:underline break-all">{lead.email}</a> : "—"],
    ["Project", lead.project ?? <span className="text-muted">General enquiry</span>],
    ["Source", <span key="s" className="font-mono text-xs">{lead.source}</span>],
    ["Received", <span key="r">{formatDhaka(lead.receivedAt)} <span className="text-muted">· <TimeAgo iso={lead.receivedAt} /></span></span>],
    ["Page", lead.pageUrl ? <a href={lead.pageUrl} target="_blank" rel="noreferrer" className="break-all text-brand hover:underline">{lead.pageUrl}</a> : "—"],
    ["Browser", lead.userAgent ? <span className="break-all text-xs text-muted">{lead.userAgent}</span> : "—"],
  ];

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Leads", href: "/admin/leads" }, { label: `#${lead.number}` }]}
        title={
          <span className="flex items-center gap-2">
            {lead.name} <StatusBadge status={lead.status} />
          </span>
        }
        description={`${lead.project ? `Interested in ${lead.project}` : "General enquiry"} · via ${lead.source}`}
        actions={
          <>
            {tel && (
              <Button href={tel} icon={<Phone size={14} />}>
                Call
              </Button>
            )}
            {wa && (
              <Button href={wa} target="_blank" icon={<MessageCircle size={14} />} className="border-[#25D366]/50 text-[#128C7E]">
                WhatsApp
              </Button>
            )}
            {lead.email && (
              <Button href={`mailto:${lead.email}?subject=${encodeURIComponent(lead.project ? `Your enquiry about ${lead.project}` : "Your enquiry to Fortress Group")}`} icon={<Mail size={14} />}>
                E-mail
              </Button>
            )}
            <Button variant="ghost" href={lead.url} target="_blank" icon={<ExternalLink size={14} />}>
              GitHub
            </Button>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3 [&>*]:min-w-0">
        <div className="grid gap-5 lg:col-span-2 [&>*]:min-w-0">
          <Card title="Enquiry" description={lead.title}>
            <dl className="grid gap-x-6 gap-y-3 text-[13px] sm:grid-cols-[120px_1fr]">
              {fields.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className="min-w-0">{v}</dd>
                </div>
              ))}
              <dt className="text-muted">Message</dt>
              <dd className="min-w-0 whitespace-pre-wrap">{lead.message ?? <span className="text-muted">No message</span>}</dd>
            </dl>
          </Card>

          <Card title="Notes" description="Visible to every back-office user; stored as comments on the GitHub issue.">
            {lead.noteList.length === 0 ? (
              <p className="text-xs text-muted">No notes yet. Write down what was agreed on the phone, when to call back, and so on.</p>
            ) : (
              <ol className="grid gap-3">
                {lead.noteList.map((n) => (
                  <NoteItem key={n.id} note={n} />
                ))}
              </ol>
            )}
            <form onSubmit={submitNote} className="mt-4 grid gap-2 border-t border-line pt-4">
              <Field label="Add a note" htmlFor="lead-note" error={noteError}>
                <Textarea id="lead-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Called at 11:00, wants a site visit on Friday…" invalid={Boolean(noteError)} disabled={notePending} />
              </Field>
              <div className="flex justify-end">
                <Button type="submit" variant="primary" icon={<Send size={14} />} loading={notePending}>
                  Add note
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <div className="grid content-start gap-5 [&>*]:min-w-0">
          <Card title="Status" description="Won, lost and spam close the issue on GitHub; the other statuses keep it open.">
            <Field label="Current status" htmlFor="lead-status">
              <Select id="lead-status" value={lead.status} disabled={statusPending} onChange={(e) => setStatus(e.target.value)} options={LEAD_STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))} />
            </Field>
            <p className="mt-2 text-xs text-muted">{statusPending ? "Saving…" : lead.state === "closed" ? "The issue is closed." : "The issue is open."}</p>
          </Card>
          <Card title="Timeline">
            <ul className="grid gap-1.5 text-xs text-muted">
              <li>
                Received <TimeAgo iso={lead.receivedAt} className="text-ink" />
              </li>
              <li>
                Last activity <TimeAgo iso={lead.updatedAt} className="text-ink" />
              </li>
              <li>
                {lead.notes} note{lead.notes === 1 ? "" : "s"}
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}

function NoteItem({ note }: { note: LeadNote }) {
  if (note.kind === "status") {
    return (
      <li className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <span className="font-medium text-ink">{note.author}</span> changed the status
        {note.from && (
          <>
            {" "}from <StatusBadge status={note.from} />
          </>
        )}
        {note.to && (
          <>
            {" "}to <StatusBadge status={note.to} />
          </>
        )}
        <span>·</span>
        <TimeAgo iso={note.createdAt} />
      </li>
    );
  }
  return (
    <li className="rounded-md border border-line bg-paper/50 px-3 py-2">
      <p className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <span className="font-medium text-ink">{note.author}</span>
        <span>·</span>
        <TimeAgo iso={note.createdAt} />
      </p>
      <p className="whitespace-pre-wrap text-[13px]">{note.body}</p>
    </li>
  );
}
