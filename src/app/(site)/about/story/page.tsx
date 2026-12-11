import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import SubNav from "@/components/SubNav";
import Stats from "@/components/Stats";
import CTA from "@/components/CTA";
import { Reveal, ImageReveal, SplitWords } from "@/components/Reveal";
import { ABOUT_LINKS, pages, stats } from "@/lib/data";

export const metadata: Metadata = { title: "Our Story" };

export default function StoryPage() {
  const page = pages.story;
  return (
    <>
      <PageHeader eyebrow={page.eyebrow} title={page.title} accent={page.accent} image={page.image}>{page.intro.map((t, i) => <p key={i}>{t}</p>)}</PageHeader>
      <SubNav links={ABOUT_LINKS} />
      <Stats />
      <section className="mx-auto max-w-[1600px] px-5 md:px-10 py-24 space-y-28">
        {page.chapters.map((c, i) => (
          <div key={c.title} className={`grid lg:grid-cols-2 gap-12 lg:gap-20 items-center ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
            <ImageReveal className={`relative rounded-sm ${i === 0 ? "aspect-square max-w-lg" : "aspect-[4/3]"}`}>
              <Image src={c.image} alt={c.title} fill sizes="50vw" className="object-cover object-top" />
            </ImageReveal>
            <div>
              <Reveal><p className="font-display text-6xl text-gold/60 mb-4">{String(i + 1).padStart(2, "0")}</p></Reveal>
              <h2 className="font-display text-4xl md:text-5xl font-light leading-[1.05]"><SplitWords text={c.title} /></h2>
              <Reveal delay={0.2} className="mt-7 space-y-5 text-stone/75 leading-relaxed max-w-xl">{c.body.map((b, k) => <p key={k}>{b}</p>)}</Reveal>
            </div>
          </div>
        ))}
      </section>
      <section className="bg-sand text-ink py-20">
        <div className="mx-auto max-w-[1600px] px-5 md:px-10 grid md:grid-cols-4 gap-8">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.08} className="border-t border-ink/15 pt-5">
              <p className="font-display text-5xl">{s.value}{s.suffix}</p>
              <p className="text-xs tracking-[0.2em] uppercase text-ink/60 mt-2">{s.label}</p>
            </Reveal>
          ))}
          <Reveal className="md:col-span-4 mt-6"><Link href="/about/chairman" className="link-underline text-xs tracking-[0.3em] uppercase text-gold">Read the chairman&apos;s message</Link></Reveal>
        </div>
      </section>
      <CTA image="/images/Tilottama.jpg" />
    </>
  );
}
