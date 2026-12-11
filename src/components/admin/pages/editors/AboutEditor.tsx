"use client";
import { useState } from "react";
import { aboutPageSchema, type AboutPage } from "@/lib/schemas";
import { savePage } from "@/server/actions/pages";
import { Card, ListEditor } from "../../ui";
import EditorFrame from "../EditorFrame";
import { ImageField, TextField } from "../fields";
import { PAGE_META } from "../registry";
import { keyOf, keyed, newKey, useDocForm, type FieldErrors, type Keyed } from "../useDocForm";
import { HeaderCard, ParagraphsField, crumbsFor } from "./common";

type Captioned = { src: string; alt: string };
type Form = Omit<AboutPage, "story" | "teaser"> & {
  story: Omit<AboutPage["story"], "images"> & { images: Keyed<Captioned>[] };
  teaser: Omit<AboutPage["teaser"], "images"> & { images: Keyed<Captioned>[] };
};

function ImagesList({ items, onChange, path, errors, hint }: { items: Keyed<Captioned>[]; onChange: (items: Keyed<Captioned>[]) => void; path: string; errors: FieldErrors; hint: string }) {
  return (
    <div className="grid gap-2">
      <ListEditor<Keyed<Captioned>>
        items={items}
        onChange={onChange}
        itemKey={keyOf}
        addLabel="Add image"
        onAdd={() => onChange([...items, { _id: newKey(), src: "", alt: "" }])}
        removeLabel={(im) => im.alt || "image"}
        renderItem={(im, i, h) => (
          <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
            <ImageField label="Image" value={im.src} onChange={(v) => h.update({ ...im, src: v ?? "" })} path={`${path}.${i}.src`} errors={errors} aspect="video" allowClear={false} />
            <TextField label="Alt text" value={im.alt} onChange={(v) => h.update({ ...im, alt: v })} path={`${path}.${i}.alt`} errors={errors} hint="Describes the picture for screen readers" />
          </div>
        )}
      />
      <p className="text-[11px] text-muted">{hint}</p>
    </div>
  );
}

export default function AboutEditor({ initial, sha }: { initial: AboutPage; sha: string }) {
  const [prepared] = useState<Form>(() => ({ ...initial, story: { ...initial.story, images: keyed(initial.story.images) }, teaser: { ...initial.teaser, images: keyed(initial.teaser.images) } }));
  const f = useDocForm<Form, AboutPage>({ initial: prepared, sha, schema: aboutPageSchema, save: (data, s) => savePage("about", data, s), successMessage: "About page saved" });
  const d = f.data;
  const E = f.errors;
  const set = f.patch;
  const story = (p: Partial<Form["story"]>) => set({ story: { ...d.story, ...p } });
  const teaser = (p: Partial<Form["teaser"]>) => set({ teaser: { ...d.teaser, ...p } });
  return (
    <EditorFrame title={PAGE_META.about.title} description={PAGE_META.about.description} breadcrumbs={crumbsFor("about")} sitePath={PAGE_META.about.path} dirty={f.dirty} saving={f.saving} onSave={f.submit} onDiscard={f.discard}>
      <div className="grid gap-5">
        <HeaderCard data={d} onChange={(next) => set(next)} errors={E}>
          <ParagraphsField label="Intro" value={d.intro} onChange={(v) => set({ intro: v })} path="intro" errors={E} resetKey={f.resetKey} rows={5} />
        </HeaderCard>
        <Card title="Our story section" description="The story block on /about (the full story lives on /about/story)">
          <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField label="Eyebrow" value={d.story.eyebrow} onChange={(v) => story({ eyebrow: v })} path="story.eyebrow" errors={E} />
              <TextField label="Title" value={d.story.title} onChange={(v) => story({ title: v })} path="story.title" errors={E} />
              <TextField label="Accent" value={d.story.accent} onChange={(v) => story({ accent: v })} path="story.accent" errors={E} />
            </div>
            <ParagraphsField label="Paragraphs" value={d.story.paragraphs} onChange={(v) => story({ paragraphs: v })} path="story.paragraphs" errors={E} resetKey={f.resetKey} rows={8} />
            <ImagesList items={d.story.images} onChange={(images) => story({ images })} path="story.images" errors={E} hint="The first image is the wide one; the next two sit side by side." />
          </div>
        </Card>
        <Card title="Home-page teaser" description="The About block on the home page">
          <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField label="Eyebrow" value={d.teaser.eyebrow} onChange={(v) => teaser({ eyebrow: v })} path="teaser.eyebrow" errors={E} />
              <TextField label="Title" value={d.teaser.title} onChange={(v) => teaser({ title: v })} path="teaser.title" errors={E} />
              <TextField label="Accent" value={d.teaser.accent} onChange={(v) => teaser({ accent: v })} path="teaser.accent" errors={E} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Badge value" value={d.teaser.badgeValue} onChange={(v) => teaser({ badgeValue: v })} path="teaser.badgeValue" errors={E} placeholder="20+" />
              <TextField label="Badge label" value={d.teaser.badgeLabel} onChange={(v) => teaser({ badgeLabel: v })} path="teaser.badgeLabel" errors={E} placeholder="Years of trust" />
            </div>
            <ImagesList items={d.teaser.images} onChange={(images) => teaser({ images })} path="teaser.images" errors={E} hint="Two images: the large one sits top-left, the small one bottom-right." />
          </div>
        </Card>
      </div>
    </EditorFrame>
  );
}
