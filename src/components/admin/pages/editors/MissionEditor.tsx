"use client";
import { useCallback, useState } from "react";
import { missionPageSchema, valuesSchema, type MissionPage, type Value } from "@/lib/schemas";
import { savePage, saveValues } from "@/server/actions/pages";
import { Card, ListEditor } from "../../ui";
import EditorFrame from "../EditorFrame";
import { ImageField, TextField } from "../fields";
import { PAGE_META } from "../registry";
import { keyOf, keyed, newKey, useDocForm, type Keyed } from "../useDocForm";
import { HeaderCard, ParagraphsField, crumbsFor } from "./common";

/** /admin/pages/mission edits two documents: pages/mission.json and values.json (the mission and vision text is on /admin/company). */
export default function MissionEditor({ initial, sha, values, valuesSha }: { initial: MissionPage; sha: string; values: Value[]; valuesSha: string }) {
  const page = useDocForm<MissionPage>({ initial, sha, schema: missionPageSchema, save: (data, s) => savePage("mission", data, s), successMessage: "Mission page saved" });
  const [preparedValues] = useState(() => keyed(values));
  const vals = useDocForm<Keyed<Value>[], Value[]>({ initial: preparedValues, sha: valuesSha, schema: valuesSchema, save: saveValues, successMessage: "Values saved" });
  const d = page.data;
  const E = page.errors;
  const set = page.patch;
  const dirty = page.dirty || vals.dirty;
  const saving = page.saving || vals.saving;
  const save = useCallback(async () => {
    let ok = true;
    if (page.dirty) ok = await page.submit();
    if (ok && vals.dirty) await vals.submit();
  }, [page, vals]);
  const discard = () => {
    page.discard();
    vals.discard();
  };
  return (
    <EditorFrame title={PAGE_META.mission.title} description={PAGE_META.mission.description} breadcrumbs={crumbsFor("mission")} sitePath={PAGE_META.mission.path} dirty={dirty} saving={saving} onSave={save} onDiscard={discard}>
      <div className="grid gap-5">
        <HeaderCard data={d} onChange={(next) => set(next)} errors={E}>
          <ParagraphsField label="Intro" value={d.intro} onChange={(v) => set({ intro: v })} path="intro" errors={E} resetKey={page.resetKey} rows={4} />
        </HeaderCard>
        <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
          <Card title="Vision image" description="Beside the mission and vision text (edit that text under Company)">
            <ImageField label="Image" value={d.visionImage} onChange={(v) => set({ visionImage: v ?? "" })} path="visionImage" errors={E} aspect="portrait" allowClear={false} />
          </Card>
          <Card title="Values section heading">
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField label="Eyebrow" value={d.valuesEyebrow} onChange={(v) => set({ valuesEyebrow: v })} path="valuesEyebrow" errors={E} />
              <TextField label="Title" value={d.valuesTitle} onChange={(v) => set({ valuesTitle: v })} path="valuesTitle" errors={E} />
              <TextField label="Accent" value={d.valuesAccent} onChange={(v) => set({ valuesAccent: v })} path="valuesAccent" errors={E} />
            </div>
          </Card>
        </div>
        <Card title="Values" description="content/values.json: title and one line each, in this order">
          <ListEditor<Keyed<Value>>
            items={vals.data}
            onChange={(items) => vals.setData(items)}
            itemKey={keyOf}
            addLabel="Add value"
            onAdd={() => vals.setData([...vals.data, { _id: newKey(), t: "", d: "" }])}
            removeLabel={(v) => v.t || "value"}
            renderItem={(v, i, h) => (
              <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
                <TextField label="Title" value={v.t} onChange={(t) => h.update({ ...v, t })} path={`${i}.t`} errors={vals.errors} required />
                <TextField label="Description" value={v.d} onChange={(dd) => h.update({ ...v, d: dd })} path={`${i}.d`} errors={vals.errors} rows={2} />
              </div>
            )}
          />
        </Card>
      </div>
    </EditorFrame>
  );
}
