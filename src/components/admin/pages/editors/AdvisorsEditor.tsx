"use client";
import { useState } from "react";
import { advisorsPageSchema, type AdvisorsPage } from "@/lib/schemas";
import { savePage } from "@/server/actions/pages";
import { Card, ListEditor } from "../../ui";
import EditorFrame from "../EditorFrame";
import { TextField } from "../fields";
import { PAGE_META } from "../registry";
import { keyOf, keyed, newKey, useDocForm, type Keyed } from "../useDocForm";
import { HeaderCard, ParagraphsField, crumbsFor } from "./common";

type Advisor = AdvisorsPage["advisors"][number];
type Form = Omit<AdvisorsPage, "advisors"> & { advisors: Keyed<Advisor>[] };

export default function AdvisorsEditor({ initial, sha }: { initial: AdvisorsPage; sha: string }) {
  const [prepared] = useState<Form>(() => ({ ...initial, advisors: keyed(initial.advisors) }));
  const f = useDocForm<Form, AdvisorsPage>({ initial: prepared, sha, schema: advisorsPageSchema, save: (data, s) => savePage("advisors", data, s), successMessage: "Advisors saved" });
  const d = f.data;
  const E = f.errors;
  const set = f.patch;
  return (
    <EditorFrame title={PAGE_META.advisors.title} description={PAGE_META.advisors.description} breadcrumbs={crumbsFor("advisors")} sitePath={PAGE_META.advisors.path} dirty={f.dirty} saving={f.saving} onSave={f.submit} onDiscard={f.discard}>
      <div className="grid gap-5">
        <HeaderCard data={d} onChange={(next) => set(next)} errors={E}>
          <ParagraphsField label="Intro" value={d.intro} onChange={(v) => set({ intro: v })} path="intro" errors={E} resetKey={f.resetKey} rows={4} />
        </HeaderCard>
        <Card title="Advisors" description="Listed after the directors (who are managed under People)">
          <ListEditor<Keyed<Advisor>>
            items={d.advisors}
            onChange={(advisors) => set({ advisors })}
            itemKey={keyOf}
            addLabel="Add advisor"
            onAdd={() => set({ advisors: [...d.advisors, { _id: newKey(), name: "", role: "", bio: "" }] })}
            removeLabel={(a) => a.name || "advisor"}
            renderItem={(a, i, h) => (
              <div className="grid gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField label="Name" value={a.name} onChange={(v) => h.update({ ...a, name: v })} path={`advisors.${i}.name`} errors={E} />
                  <TextField label="Role" value={a.role} onChange={(v) => h.update({ ...a, role: v })} path={`advisors.${i}.role`} errors={E} />
                </div>
                <TextField label="Bio" value={a.bio} onChange={(v) => h.update({ ...a, bio: v })} path={`advisors.${i}.bio`} errors={E} rows={3} />
              </div>
            )}
          />
        </Card>
      </div>
    </EditorFrame>
  );
}
