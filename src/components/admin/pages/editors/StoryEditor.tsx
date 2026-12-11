"use client";
import { useState } from "react";
import { storyPageSchema, type StoryPage } from "@/lib/schemas";
import { savePage } from "@/server/actions/pages";
import { Card, Field, ListEditor, ParagraphsEditor } from "../../ui";
import EditorFrame from "../EditorFrame";
import { ImageField, TextField } from "../fields";
import { PAGE_META } from "../registry";
import { errorAt, keyOf, keyed, newKey, useDocForm, type Keyed } from "../useDocForm";
import { HeaderCard, ParagraphsField, crumbsFor } from "./common";

type Chapter = StoryPage["chapters"][number];
type Form = Omit<StoryPage, "chapters"> & { chapters: Keyed<Chapter>[] };

export default function StoryEditor({ initial, sha }: { initial: StoryPage; sha: string }) {
  const [prepared] = useState<Form>(() => ({ ...initial, chapters: keyed(initial.chapters) }));
  const f = useDocForm<Form, StoryPage>({ initial: prepared, sha, schema: storyPageSchema, save: (data, s) => savePage("story", data, s), successMessage: "Story saved" });
  const d = f.data;
  const E = f.errors;
  const set = f.patch;
  return (
    <EditorFrame title={PAGE_META.story.title} description={PAGE_META.story.description} breadcrumbs={crumbsFor("story")} sitePath={PAGE_META.story.path} dirty={f.dirty} saving={f.saving} onSave={f.submit} onDiscard={f.discard}>
      <div className="grid gap-5">
        <HeaderCard data={d} onChange={(next) => set(next)} errors={E}>
          <ParagraphsField label="Intro" value={d.intro} onChange={(v) => set({ intro: v })} path="intro" errors={E} resetKey={f.resetKey} rows={4} />
        </HeaderCard>
        <Card title="Chapters" description="Alternating image and text blocks, in this order">
          <ListEditor<Keyed<Chapter>>
            items={d.chapters}
            onChange={(chapters) => set({ chapters })}
            itemKey={keyOf}
            addLabel="Add chapter"
            onAdd={() => set({ chapters: [...d.chapters, { _id: newKey(), title: "", image: "", body: [] }] })}
            removeLabel={(c) => c.title || "chapter"}
            renderItem={(c, i, h) => (
              <div className="grid gap-3 lg:grid-cols-[260px_1fr]">
                <ImageField label="Image" value={c.image} onChange={(v) => h.update({ ...c, image: v ?? "" })} path={`chapters.${i}.image`} errors={E} aspect="video" allowClear={false} />
                <div className="grid gap-3">
                  <TextField label="Title" value={c.title} onChange={(v) => h.update({ ...c, title: v })} path={`chapters.${i}.title`} errors={E} />
                  <Field label="Body" hint="Separate paragraphs with a blank line" error={errorAt(E, `chapters.${i}.body`)}>
                    <ParagraphsEditor key={`${c._id}-${f.resetKey}`} value={c.body} onChange={(v) => h.update({ ...c, body: v })} rows={5} />
                  </Field>
                </div>
              </div>
            )}
          />
        </Card>
      </div>
    </EditorFrame>
  );
}
