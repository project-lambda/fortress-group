"use client";
import { useState } from "react";
import { csrPageSchema, type CsrPage } from "@/lib/schemas";
import { savePage } from "@/server/actions/pages";
import { Card, ListEditor } from "../../ui";
import EditorFrame from "../EditorFrame";
import { ImageField, TextField } from "../fields";
import { PAGE_META } from "../registry";
import { keyOf, keyed, newKey, useDocForm, type Keyed } from "../useDocForm";
import { HeaderCard, ParagraphsField, crumbsFor } from "./common";

type Initiative = CsrPage["initiatives"][number];
type Form = Omit<CsrPage, "initiatives"> & { initiatives: Keyed<Initiative>[] };

export default function CsrEditor({ initial, sha }: { initial: CsrPage; sha: string }) {
  const [prepared] = useState<Form>(() => ({ ...initial, initiatives: keyed(initial.initiatives) }));
  const f = useDocForm<Form, CsrPage>({ initial: prepared, sha, schema: csrPageSchema, save: (data, s) => savePage("csr", data, s), successMessage: "CSR page saved" });
  const d = f.data;
  const E = f.errors;
  const set = f.patch;
  return (
    <EditorFrame title={PAGE_META.csr.title} description={PAGE_META.csr.description} breadcrumbs={crumbsFor("csr")} sitePath={PAGE_META.csr.path} dirty={f.dirty} saving={f.saving} onSave={f.submit} onDiscard={f.discard}>
      <div className="grid gap-5">
        <HeaderCard data={d} onChange={(next) => set(next)} errors={E}>
          <ParagraphsField label="Intro" value={d.intro} onChange={(v) => set({ intro: v })} path="intro" errors={E} resetKey={f.resetKey} rows={4} />
        </HeaderCard>
        <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
          <Card title="Photo" description="Beside the intro">
            <ImageField label="Image" value={d.photo} onChange={(v) => set({ photo: v ?? "" })} path="photo" errors={E} aspect="portrait" allowClear={false} />
          </Card>
          <Card title="Commitments heading">
            <TextField label="Eyebrow" value={d.commitmentsEyebrow} onChange={(v) => set({ commitmentsEyebrow: v })} path="commitmentsEyebrow" errors={E} hint="Above the list of initiatives" />
          </Card>
        </div>
        <Card title="Initiatives" description="One block each, in this order; the image is optional">
          <ListEditor<Keyed<Initiative>>
            items={d.initiatives}
            onChange={(initiatives) => set({ initiatives })}
            itemKey={keyOf}
            addLabel="Add initiative"
            onAdd={() => set({ initiatives: [...d.initiatives, { _id: newKey(), title: "", text: "", image: null }] })}
            removeLabel={(it) => it.title || "initiative"}
            renderItem={(it, i, h) => (
              <div className="grid gap-3 lg:grid-cols-[240px_1fr]">
                <ImageField label="Image" value={it.image} onChange={(v) => h.update({ ...it, image: v })} path={`initiatives.${i}.image`} errors={E} aspect="video" />
                <div className="grid gap-3">
                  <TextField label="Title" value={it.title} onChange={(v) => h.update({ ...it, title: v })} path={`initiatives.${i}.title`} errors={E} />
                  <TextField label="Text" value={it.text} onChange={(v) => h.update({ ...it, text: v })} path={`initiatives.${i}.text`} errors={E} rows={3} />
                </div>
              </div>
            )}
          />
        </Card>
      </div>
    </EditorFrame>
  );
}
