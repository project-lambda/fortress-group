import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Building2, HardHat, Headset, Megaphone, Scale, Wallet } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import SubNav from "@/components/SubNav";
import ComingSoon from "@/components/ComingSoon";
import CTA from "@/components/CTA";
import { Reveal } from "@/components/Reveal";
import { ABOUT_LINKS, directors, experts, pages } from "@/lib/data";
import type { DEPARTMENT_ICONS } from "@/lib/schemas";

const ICONS: Record<(typeof DEPARTMENT_ICONS)[number], typeof Megaphone> = { megaphone: Megaphone, hardhat: HardHat, building: Building2, headset: Headset, wallet: Wallet, scale: Scale };

export const metadata: Metadata = { title: "Departments" };

export default function DepartmentsPage() {
  const page = pages.departments;
  const ops = directors.find((d) => /Chief Engineer/i.test(d.role));
  const people = (team: "sales" | "engineering" | null) => (team === "sales" ? experts.length : team === "engineering" ? (ops ? 1 : 0) : 0);
  return (
    <>
      <PageHeader eyebrow={page.eyebrow} title={page.title} accent={page.accent} image={page.image}>
        {page.intro.map((t, i) => <p key={i}>{t}</p>)}
      </PageHeader>
      <SubNav links={ABOUT_LINKS} />
      <section className="mx-auto max-w-[1600px] px-5 md:px-10 py-20">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {page.departments.map((d, i) => {
            const Icon = ICONS[d.icon];
            const n = people(d.team);
            return (
              <Reveal key={d.name} delay={(i % 3) * 0.08} className="rounded-sm border hairline bg-ink-2 p-8">
                <Icon size={20} className="text-gold mb-6" />
                <h3 className="font-display text-2xl md:text-3xl font-light">{d.name}</h3>
                <p className="mt-3 text-sm text-stone/70 leading-relaxed">{d.summary}</p>
                {d.responsibilities.length > 0 && (
                  <ul className="mt-4 space-y-1 text-sm text-stone/60">{d.responsibilities.map((r) => <li key={r}>· {r}</li>)}</ul>
                )}
                {n > 0 && <p className="mt-5 text-[10px] tracking-[0.25em] uppercase text-mist">{n} {n === 1 ? "profile" : "profiles"} online</p>}
              </Reveal>
            );
          })}
        </div>
      </section>
      <section className="bg-sand text-ink py-20">
        <div className="mx-auto max-w-[1600px] px-5 md:px-10">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10"><div><p className="eyebrow mb-3">Sales & marketing</p><h2 className="font-display text-4xl md:text-5xl font-light">Meet the <em className="text-gold">team</em></h2></div><Link href="/team" className="link-underline text-xs tracking-[0.3em] uppercase text-ink/70">All people</Link></Reveal>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-5">
            {ops && (
              <Reveal>
                <Link href={`/team/${ops.slug}`} className="group block">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-sm bg-stone">{ops.image && <Image src={ops.image} alt={ops.name} fill sizes="20vw" className="object-cover object-top" />}</div>
                  <p className="mt-4 font-display text-lg leading-tight">{ops.name}</p>
                  <p className="text-[11px] tracking-wider uppercase text-ink/60 mt-1">Engineering & Operations</p>
                </Link>
              </Reveal>
            )}
            {experts.map((e, i) => (
              <Reveal key={e.slug} delay={i * 0.05}>
                <Link href={`/team/${e.slug}`} className="group block">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-sm bg-stone grayscale group-hover:grayscale-0 transition-all duration-700">{e.image && <Image src={e.image} alt={e.name} fill sizes="20vw" className="object-cover object-top" />}</div>
                  <p className="mt-4 font-display text-lg leading-tight">{e.name}</p>
                  <p className="text-[11px] tracking-wider uppercase text-ink/60 mt-1">{e.role}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-[1600px] px-5 md:px-10 py-20"><ComingSoon what="The full departments directory" /></section>
      <CTA image="/images/Tilottama.jpg" />
    </>
  );
}
