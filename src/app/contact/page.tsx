import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import LeadForm from "@/components/LeadForm";
import { Reveal } from "@/components/Reveal";
import { company, pages, projects } from "@/lib/data";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  const page = pages.contact;
  const rows = [
    { I: MapPin, k: "Head office", v: company.address, note: page.officeNote },
    { I: Phone, k: "Hotline", v: `${company.phone} · ${company.phone2}` },
    { I: Mail, k: "Email", v: company.email },
    ...(page.hours ? [{ I: Clock, k: "Office hours", v: page.hours }] : []),
  ];
  return (
    <>
      <PageHeader eyebrow={page.eyebrow} title={page.title} accent={page.accent} image={page.image}>
        {page.intro}
      </PageHeader>
      <section className="mx-auto max-w-[1600px] px-5 md:px-10 pb-28 grid lg:grid-cols-[0.9fr_1.1fr] gap-16">
        <div className="space-y-10">
          {rows.map(({ I, k, v, note }, i) => (
            <Reveal key={k} delay={i * 0.1} className="flex gap-5 border-b hairline pb-8">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/50 text-gold"><I size={18} /></span>
              <div><p className="eyebrow mb-2">{k}</p><p className="text-stone/85 leading-relaxed">{v}</p>{note && <p className="mt-2 text-sm text-stone/60 leading-relaxed">{note}</p>}</div>
            </Reveal>
          ))}
          <Reveal delay={0.3} className="overflow-hidden rounded-sm border hairline">
            <iframe title="Fortress Group office" loading="lazy" className="h-80 w-full grayscale invert-[0.9] contrast-[0.9]" src={`https://www.google.com/maps?q=${encodeURIComponent(company.mapQuery)}&output=embed`} />
          </Reveal>
        </div>
        <Reveal delay={0.15}>
          <h2 className="font-display text-4xl font-light mb-8">Request a <em className="text-gold">callback</em></h2>
          <LeadForm source="contact-page" projects={projects.map((p) => ({ slug: p.slug, title: p.title }))} />
        </Reveal>
      </section>
    </>
  );
}
