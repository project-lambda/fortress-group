"use client";
import { ExternalLink } from "lucide-react";
import { companySchema, type Company } from "@/lib/schemas";
import { saveCompany } from "@/server/actions/company";
import { Card } from "../ui";
import EditorFrame from "../pages/EditorFrame";
import { StringListEditor, TextField } from "../pages/fields";
import { useDocForm } from "../pages/useDocForm";

const SOCIALS: { key: keyof Company["socials"]; label: string; optional?: boolean }[] = [
  { key: "facebook", label: "Facebook" },
  { key: "instagram", label: "Instagram" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "youtube", label: "YouTube" },
  { key: "tiktok", label: "TikTok", optional: true },
  { key: "whatsapp", label: "WhatsApp link" },
];

/** /admin/company: every field of content/company.json. */
export default function CompanyForm({ initial, sha }: { initial: Company; sha: string }) {
  const f = useDocForm<Company>({ initial, sha, schema: companySchema, save: saveCompany, successMessage: "Company details saved" });
  const d = f.data;
  const E = f.errors;
  const set = f.patch;
  const social = (key: keyof Company["socials"], v: string) => set({ socials: { ...d.socials, [key]: key === "tiktok" ? v || undefined : v } });
  const videoId = d.videoId.trim();

  return (
    <EditorFrame title="Company" description="Name, contact details, socials, sister concerns and the film." sitePath="/contact" dirty={f.dirty} saving={f.saving} onSave={f.submit} onDiscard={f.discard}>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Identity" description="Navbar, footer, page titles and the About page">
          <div className="grid gap-4">
            <TextField label="Name" value={d.name} onChange={(v) => set({ name: v })} path="name" errors={E} required />
            <TextField label="Tagline" value={d.tagline} onChange={(v) => set({ tagline: v })} path="tagline" errors={E} />
            <TextField label="About" value={d.about} onChange={(v) => set({ about: v })} path="about" errors={E} rows={6} hint="One paragraph; also the default page description" />
          </div>
        </Card>
        <Card title="Mission and vision" description="Shown on /about/mission">
          <div className="grid gap-4">
            <TextField label="Mission" value={d.mission} onChange={(v) => set({ mission: v })} path="mission" errors={E} rows={4} />
            <TextField label="Vision" value={d.vision} onChange={(v) => set({ vision: v })} path="vision" errors={E} rows={4} />
          </div>
        </Card>
        <Card title="Contact" description="Footer, contact page, call and WhatsApp buttons">
          <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Phone" value={d.phone} onChange={(v) => set({ phone: v })} path="phone" errors={E} type="tel" />
              <TextField label="Second phone" value={d.phone2} onChange={(v) => set({ phone2: v })} path="phone2" errors={E} type="tel" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="E-mail" value={d.email} onChange={(v) => set({ email: v })} path="email" errors={E} type="email" />
              <TextField label="WhatsApp number" value={d.whatsapp} onChange={(v) => set({ whatsapp: v })} path="whatsapp" errors={E} hint="Digits only, country code without +, e.g. 8801404040171" mono />
            </div>
            <TextField label="Address" value={d.address} onChange={(v) => set({ address: v })} path="address" errors={E} rows={3} />
            <TextField label="Map search" value={d.mapQuery} onChange={(v) => set({ mapQuery: v })} path="mapQuery" errors={E} hint="What the Google Maps embed on the contact page searches for" />
          </div>
        </Card>
        <Card title="Social links" description="Full URLs; the footer shows the ones that are filled in">
          <div className="grid gap-4">
            {SOCIALS.map((s) => (
              <TextField key={s.key} label={s.optional ? `${s.label} (optional)` : s.label} value={d.socials[s.key] ?? ""} onChange={(v) => social(s.key, v)} path={`socials.${s.key}`} errors={E} type="url" />
            ))}
          </div>
        </Card>
        <Card title="Sister concerns" description="Names listed in the footer, in this order">
          <StringListEditor items={d.sisterConcerns} onChange={(items) => set({ sisterConcerns: items })} addLabel="Add concern" placeholder="Fortress Holdings Ltd." errors={E} path="sisterConcerns" />
        </Card>
        <Card title="The film" description="YouTube video embedded on the home page">
          <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
            <TextField
              label="YouTube video id"
              value={d.videoId}
              onChange={(v) => set({ videoId: v.replace(/^.*(?:v=|youtu\.be\/|embed\/)([\w-]{6,})(?:[?&#].*)?$/, "$1").trim() })}
              path="videoId"
              errors={E}
              mono
              hint="The part after v= in the video's URL; pasting a full URL works too"
            />
            <div className="grid gap-1.5">
              <span className="text-xs font-medium text-ink/80">Preview</span>
              <div className="relative aspect-video overflow-hidden rounded-md border border-line bg-paper">
                {videoId ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`https://img.youtube.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full place-items-center text-xs text-muted">No video</div>
                )}
              </div>
              {videoId && (
                <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-brand hover:underline">
                  Open on YouTube <ExternalLink size={12} />
                </a>
              )}
            </div>
          </div>
        </Card>
      </div>
    </EditorFrame>
  );
}
