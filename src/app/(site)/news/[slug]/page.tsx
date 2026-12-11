import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { Reveal } from "@/components/Reveal";
import CTA from "@/components/CTA";
import { getNews, news } from "@/lib/data";

// One page per published item (unpublished ones never reach site.json, so they are neither built nor linked).
export function generateStaticParams() { return news.map((n) => ({ slug: n.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const n = getNews((await params).slug);
  return n ? { title: n.title, description: n.excerpt || undefined, openGraph: n.image ? { images: [n.image] } : undefined } : { title: "News" };
}

const formatDate = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const n = getNews((await params).slug);
  if (!n) notFound();
  const more = news.filter((x) => x.slug !== n.slug).slice(0, 3);
  return (
    <>
      <PageHeader eyebrow={formatDate(n.date)} title={n.title} image={n.image ?? undefined}>
        {n.excerpt}
      </PageHeader>
      <section className="mx-auto max-w-[1600px] px-5 md:px-10 pb-24 grid lg:grid-cols-[0.8fr_1.2fr] gap-16">
        <div className="lg:sticky lg:top-32 h-fit">
          <Reveal><Link href="/news" className="inline-flex items-center gap-2 text-xs tracking-[0.3em] uppercase text-stone/70 hover:text-gold"><ArrowLeft size={14} /> All news</Link></Reveal>
          {n.image && (
            <Reveal delay={0.1} className="relative mt-8 aspect-[4/3] overflow-hidden rounded-sm bg-ink-3">
              <Image src={n.image} alt={n.title} fill priority sizes="40vw" className="object-cover" />
            </Reveal>
          )}
        </div>
        <div>
          <Reveal><p className="eyebrow mb-5">The story</p></Reveal>
          <Reveal delay={0.1} className="space-y-5 text-lg leading-relaxed text-stone/80">
            {n.body.length ? n.body.map((t, i) => <p key={i}>{t}</p>) : <p>{n.excerpt || `Fortress Group shared this moment on ${formatDate(n.date)}. The full story follows soon.`}</p>}
          </Reveal>
        </div>
      </section>
      {more.length > 0 && (
        <section className="mx-auto max-w-[1600px] px-5 md:px-10 pb-28">
          <Reveal><p className="eyebrow mb-4">More news</p><h2 className="font-display text-4xl md:text-5xl font-light mb-10">Elsewhere at <em className="text-gold">Fortress</em></h2></Reveal>
          <div className="grid md:grid-cols-3 gap-8">
            {more.map((m, i) => (
              <Reveal key={m.slug} delay={i * 0.1}>
                <Link href={`/news/${m.slug}`} className="group block">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-ink-3">
                    {m.image && <Image src={m.image} alt={m.title} fill sizes="33vw" className="object-cover transition-transform duration-1000 group-hover:scale-105" />}
                  </div>
                  <p className="mt-5 eyebrow">{formatDate(m.date)}</p>
                  <h3 className="mt-2 font-display text-2xl font-light group-hover:text-gold transition-colors">{m.title}</h3>
                  <span className="mt-3 inline-flex items-center gap-2 text-xs tracking-[0.25em] uppercase text-stone/70 group-hover:text-gold transition-colors">Read more <ArrowRight size={14} /></span>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}
      <CTA image="/images/Lavender.jpg" />
    </>
  );
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <Suspense><Content params={params} /></Suspense>;
}
