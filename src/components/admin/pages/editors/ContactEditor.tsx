"use client";
import { contactPageSchema, type ContactPage } from "@/lib/schemas";
import { savePage } from "@/server/actions/pages";
import { Card } from "../../ui";
import EditorFrame from "../EditorFrame";
import { TextField } from "../fields";
import { PAGE_META } from "../registry";
import { useDocForm } from "../useDocForm";
import { HeaderCard, crumbsFor } from "./common";

export default function ContactEditor({ initial, sha }: { initial: ContactPage; sha: string }) {
  const f = useDocForm<ContactPage>({ initial, sha, schema: contactPageSchema, save: (data, s) => savePage("contact", data, s), successMessage: "Contact page saved" });
  const d = f.data;
  const E = f.errors;
  const set = f.patch;
  return (
    <EditorFrame title={PAGE_META.contact.title} description={PAGE_META.contact.description} breadcrumbs={crumbsFor("contact")} sitePath={PAGE_META.contact.path} dirty={f.dirty} saving={f.saving} onSave={f.submit} onDiscard={f.discard}>
      <div className="grid gap-5">
        <HeaderCard data={d} onChange={(next) => set(next)} errors={E}>
          <TextField label="Intro" value={d.intro} onChange={(v) => set({ intro: v })} path="intro" errors={E} rows={3} />
        </HeaderCard>
        <Card title="Office details" description="Phone, e-mail and address come from Company">
          <div className="grid gap-4">
            <TextField label="Office hours" value={d.hours} onChange={(v) => set({ hours: v })} path="hours" errors={E} placeholder="Sat–Thu, 10:00–18:00" hint="Shown as an extra row when filled in" />
            <TextField label="Office note" value={d.officeNote} onChange={(v) => set({ officeNote: v })} path="officeNote" errors={E} rows={2} placeholder="Visitor parking at the rear of the building" hint="Small print under the head-office address" />
          </div>
        </Card>
      </div>
    </EditorFrame>
  );
}
