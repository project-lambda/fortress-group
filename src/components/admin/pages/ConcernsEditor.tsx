"use client";
import { useState } from "react";
import { concernsSchema, type Concern } from "@/lib/schemas";
import { saveConcerns } from "@/server/actions/concerns";
import { Card, Field, ListEditor, SlugInput } from "../ui";
import EditorFrame from "./EditorFrame";
import { ImageField, TextField } from "./fields";
import { errorAt, keyOf, keyed, newKey, useDocForm, type Keyed } from "./useDocForm";

/** a new row derives its slug from the title until the slug is edited; existing rows start locked */
type Row = Keyed<Concern> & { _fresh?: boolean; _unlocked?: boolean };

/** /admin/pages/concerns: content/concerns.json, the logo strip under Awards on the home page. */
export default function ConcernsEditor({ initial, sha }: { initial: Concern[]; sha: string }) {
  const [prepared] = useState<Row[]>(() => keyed(initial));
  const f = useDocForm<Row[], Concern[]>({ initial: prepared, sha, schema: concernsSchema, save: saveConcerns, successMessage: "Logo strip saved" });
  const E = f.errors;
  return (
    <EditorFrame
      title="Concerns logo strip"
      description="The sister-concern logos shown under Awards on the home page, in this order."
      breadcrumbs={[{ label: "Pages", href: "/admin/pages" }, { label: "Concerns logo strip" }]}
      sitePath="/#awards"
      dirty={f.dirty}
      saving={f.saving}
      onSave={f.submit}
      onDiscard={f.discard}
    >
      <Card title="Logos" description="Transparent PNGs work best; drag to reorder">
        <ListEditor<Row>
          items={f.data}
          onChange={(items) => f.setData(items)}
          itemKey={keyOf}
          addLabel="Add logo"
          onAdd={() => f.setData([...f.data, { _id: newKey(), _fresh: true, slug: "", title: "", image: null }])}
          removeLabel={(c) => c.title || "logo"}
          renderItem={(c, i, h) => (
            <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
              <ImageField label="Logo" value={c.image} onChange={(v) => h.update({ ...c, image: v })} path={`${i}.image`} errors={E} aspect="square" />
              <div className="grid gap-3">
                <TextField label="Title" value={c.title} onChange={(v) => h.update({ ...c, title: v })} path={`${i}.title`} errors={E} required hint="Alt text of the logo" />
                <Field label="Key" hint="Identifier only; derived from the title for a new logo" error={errorAt(E, `${i}.slug`)}>
                  <SlugInput
                    value={c.slug}
                    onChange={(slug) => h.update({ ...c, slug })}
                    from={c._fresh ? c.title : undefined}
                    locked={!c._fresh && !c._unlocked}
                    onLockedChange={c._fresh ? undefined : (locked) => h.update({ ...c, _unlocked: !locked })}
                    prefix=""
                    name={`concern-${i}`}
                  />
                </Field>
              </div>
            </div>
          )}
        />
      </Card>
    </EditorFrame>
  );
}
