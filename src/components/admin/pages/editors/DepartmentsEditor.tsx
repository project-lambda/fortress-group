"use client";
import { Building2, HardHat, Headset, Megaphone, Scale, Wallet, type LucideIcon } from "lucide-react";
import { useId, useState } from "react";
import { DEPARTMENT_ICONS, departmentsPageSchema, type DepartmentsPage } from "@/lib/schemas";
import { savePage } from "@/server/actions/pages";
import { Card, Field, ListEditor, Select } from "../../ui";
import EditorFrame from "../EditorFrame";
import { StringListEditor, TextField } from "../fields";
import { PAGE_META } from "../registry";
import { errorAt, keyOf, keyed, newKey, useDocForm, type Keyed } from "../useDocForm";
import { HeaderCard, ParagraphsField, crumbsFor } from "./common";

type Department = DepartmentsPage["departments"][number];
type Form = Omit<DepartmentsPage, "departments"> & { departments: Keyed<Department>[] };

const ICONS: Record<(typeof DEPARTMENT_ICONS)[number], LucideIcon> = { megaphone: Megaphone, hardhat: HardHat, building: Building2, headset: Headset, wallet: Wallet, scale: Scale };
const ICON_OPTIONS = DEPARTMENT_ICONS.map((v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }));
const TEAM_OPTIONS = [
  { value: "", label: "No team count" },
  { value: "sales", label: "Sales team (the experts)" },
  { value: "engineering", label: "Engineering (the Chief Engineer)" },
];

function DepartmentRow({ dep, i, errors, resetKey, update }: { dep: Keyed<Department>; i: number; errors: Record<string, string>; resetKey: number; update: (d: Keyed<Department>) => void }) {
  const iconId = useId();
  const teamId = useId();
  const Icon = ICONS[dep.icon];
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-[150px_1fr_220px]">
        <Field label="Icon" htmlFor={iconId} error={errorAt(errors, `departments.${i}.icon`)}>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-brand-light text-brand">{Icon && <Icon size={15} />}</span>
            <Select id={iconId} value={dep.icon} onChange={(e) => update({ ...dep, icon: e.target.value as Department["icon"] })} options={ICON_OPTIONS} className="flex-1" />
          </div>
        </Field>
        <TextField label="Name" value={dep.name} onChange={(v) => update({ ...dep, name: v })} path={`departments.${i}.name`} errors={errors} />
        <Field label="People count" htmlFor={teamId} error={errorAt(errors, `departments.${i}.team`)} hint="Which team size to show on the card">
          <Select id={teamId} value={dep.team ?? ""} onChange={(e) => update({ ...dep, team: (e.target.value || null) as Department["team"] })} options={TEAM_OPTIONS} />
        </Field>
      </div>
      <TextField label="Summary" value={dep.summary} onChange={(v) => update({ ...dep, summary: v })} path={`departments.${i}.summary`} errors={errors} rows={2} />
      <Field label="Responsibilities" hint="Optional bullet list on the card">
        <StringListEditor key={resetKey} items={dep.responsibilities} onChange={(responsibilities) => update({ ...dep, responsibilities })} addLabel="Add responsibility" placeholder="Site supervision" errors={errors} path={`departments.${i}.responsibilities`} />
      </Field>
    </div>
  );
}

export default function DepartmentsEditor({ initial, sha }: { initial: DepartmentsPage; sha: string }) {
  const [prepared] = useState<Form>(() => ({ ...initial, departments: keyed(initial.departments) }));
  const f = useDocForm<Form, DepartmentsPage>({ initial: prepared, sha, schema: departmentsPageSchema, save: (data, s) => savePage("departments", data, s), successMessage: "Departments saved" });
  const d = f.data;
  const E = f.errors;
  const set = f.patch;
  return (
    <EditorFrame title={PAGE_META.departments.title} description={PAGE_META.departments.description} breadcrumbs={crumbsFor("departments")} sitePath={PAGE_META.departments.path} dirty={f.dirty} saving={f.saving} onSave={f.submit} onDiscard={f.discard}>
      <div className="grid gap-5">
        <HeaderCard data={d} onChange={(next) => set(next)} errors={E}>
          <ParagraphsField label="Intro" value={d.intro} onChange={(v) => set({ intro: v })} path="intro" errors={E} resetKey={f.resetKey} rows={3} />
        </HeaderCard>
        <Card title="Departments" description="One card each, in this order">
          <ListEditor<Keyed<Department>>
            items={d.departments}
            onChange={(departments) => set({ departments })}
            itemKey={keyOf}
            addLabel="Add department"
            onAdd={() => set({ departments: [...d.departments, { _id: newKey(), icon: "building", name: "", summary: "", responsibilities: [], team: null }] })}
            removeLabel={(dep) => dep.name || "department"}
            renderItem={(dep, i, h) => <DepartmentRow dep={dep} i={i} errors={E} resetKey={f.resetKey} update={h.update} />}
          />
        </Card>
      </div>
    </EditorFrame>
  );
}
