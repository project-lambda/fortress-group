"use client";
import { chairmanPageSchema, type ChairmanPage } from "@/lib/schemas";
import { savePage } from "@/server/actions/pages";
import { Card } from "../../ui";
import EditorFrame from "../EditorFrame";
import { ImageField, TextField } from "../fields";
import { PAGE_META } from "../registry";
import { useDocForm } from "../useDocForm";
import { HeaderCard, ParagraphsField, crumbsFor } from "./common";

export default function ChairmanEditor({ initial, sha }: { initial: ChairmanPage; sha: string }) {
  const f = useDocForm<ChairmanPage>({ initial, sha, schema: chairmanPageSchema, save: (data, s) => savePage("chairman", data, s), successMessage: "Chairman's message saved" });
  const d = f.data;
  const E = f.errors;
  const set = f.patch;
  return (
    <EditorFrame title={PAGE_META.chairman.title} description={PAGE_META.chairman.description} breadcrumbs={crumbsFor("chairman")} sitePath={PAGE_META.chairman.path} dirty={f.dirty} saving={f.saving} onSave={f.submit} onDiscard={f.discard}>
      <div className="grid gap-5">
        <HeaderCard data={d} onChange={(next) => set(next)} errors={E} />
        <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
          <Card title="Portrait">
            <ImageField label="Photo" value={d.portrait} onChange={(v) => set({ portrait: v ?? "" })} path="portrait" errors={E} aspect="portrait" allowClear={false} />
          </Card>
          <Card title="The chairman" description="Also shown in the chairman block on /about">
            <div className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Name" value={d.name} onChange={(v) => set({ name: v })} path="name" errors={E} />
                <TextField label="Role" value={d.role} onChange={(v) => set({ role: v })} path="role" errors={E} />
              </div>
              <TextField label="Director profile" value={d.personSlug} onChange={(v) => set({ personSlug: v })} path="personSlug" errors={E} mono hint="Slug of the matching director under People, for the “Full profile” link (e.g. md-abdul-kader)" />
              <TextField label="Quote" value={d.quote} onChange={(v) => set({ quote: v })} path="quote" errors={E} rows={2} hint="Pull quote at the top of the message" />
              <ParagraphsField label="Message" value={d.message} onChange={(v) => set({ message: v })} path="message" errors={E} resetKey={f.resetKey} rows={10} />
              <TextField label="Signature" value={d.signature} onChange={(v) => set({ signature: v })} path="signature" errors={E} hint="Line under the message, e.g. the name in script" />
            </div>
          </Card>
        </div>
      </div>
    </EditorFrame>
  );
}
