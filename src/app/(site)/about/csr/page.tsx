import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import SubNav from "@/components/SubNav";
import ComingSoon from "@/components/ComingSoon";
import CTA from "@/components/CTA";
import { Reveal, ImageReveal } from "@/components/Reveal";
import { ABOUT_LINKS, concernPages, pages, values } from "@/lib/data";

export const metadata: Metadata = { title: "CSR" };

export default function CsrPage() {
  const page = pages.csr;
  const foundation = concernPages.find((c) => c.slug === "fortress-foundation");
  const v = values.filter((x) => /Sustainability|Community/.test(x.t));
  return (
    <>
      <PageHeader eyebrow={page.eyebrow} title={page.title} accent={page.accent} image={page.image}>
        {page.intro.map((t, i) => <p key={i}>{t}</p>)}
      </PageHeader>
      <SubNav links={ABOUT_LINKS} />
      <section className="mx-auto max-w-[1600px] px-5 md:px-10 py-24 grid lg:grid-cols-2 gap-14 items-center">
        <ImageReveal className="relative aspect-[4/3] rounded-sm"><Image src={page.photo} alt="Fortress CSR" fill sizes="50vw" className="object-cover" /></ImageReveal>
        <div>
          <Reveal><p className="eyebrow mb-5">{page.commitmentsEyebrow}</p></Reveal>
          <div className="space-y-8">
            {v.map((x, i) => (
              <Reveal key={x.t} delay={i * 0.1} className="border-t hairline pt-6">
                <h3 className="font-display text-3xl font-light">{x.t}</h3>
                <p className="mt-2 text-stone/70 leading-relaxed">{x.d}</p>
              </Reveal>
            ))}
            {foundation && (
              <Reveal delay={0.2} className="border-t hairline pt-6">
                <h3 className="font-display text-3xl font-light">{foundation.title}</h3>
                <p className="mt-2 text-stone/70 leading-relaxed">{foundation.summary[0]}</p>
                <Link href={`/concerns/${foundation.slug}`} className="link-underline mt-4 inline-block text-xs tracking-[0.3em] uppercase text-gold">About the foundation</Link>
              </Reveal>
            )}
          </div>
        </div>
      </section>
      {page.initiatives.length > 0 && (
        <section className="mx-auto max-w-[1600px] px-5 md:px-10 pb-24 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {page.initiatives.map((it, i) => (
            <Reveal key={it.title} delay={(i % 3) * 0.08} className="rounded-sm border hairline bg-ink-2 overflow-hidden">
              {it.image && <div className="relative aspect-[4/3]"><Image src={it.image} alt={it.title} fill sizes="33vw" className="object-cover" /></div>}
              <div className="p-8">
                <h3 className="font-display text-2xl md:text-3xl font-light">{it.title}</h3>
                <p className="mt-3 text-sm text-stone/70 leading-relaxed">{it.text}</p>
              </div>
            </Reveal>
          ))}
        </section>
      )}
      <section className="mx-auto max-w-[1600px] px-5 md:px-10 pb-24"><ComingSoon what="The CSR report" /></section>
      <CTA image="/images/Tilottama.jpg" />
    </>
  );
}
