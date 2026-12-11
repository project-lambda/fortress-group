"use client";
import { MapPin, RotateCcw, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import type { AreaDoc } from "@/lib/schemas";
import { saveAreas } from "@/server/actions/areas";
import { Button, Card, Dialog, Field, ImagePicker, Input, ListEditor, PageHeader, SlugInput, isValidSlug, useToast } from "../ui";

export interface ProjectRef {
  slug: string;
  name: string;
  area: string | null;
}

interface Row extends AreaDoc {
  _key: string;
  /** the saved name this row started from, so a rename can carry its projects along */
  _from: string | null;
}

const strip = ({ slug, name, image }: Row): AreaDoc => ({ slug, name: name.trim(), image });
const toRows = (areas: AreaDoc[]): Row[] => areas.map((a, i) => ({ ...a, _key: `${a.slug}-${i}`, _from: a.name }));

interface Rename {
  from: string;
  to: string;
  projects: ProjectRef[];
}

export default function AreasEditor({ areas, sha, projects }: { areas: AreaDoc[]; sha: string | null; projects: ProjectRef[] }) {
  const router = useRouter();
  const toast = useToast();
  const seq = useRef(0);
  const uid = useId();
  const [rows, setRows] = useState<Row[]>(() => toRows(areas));
  const [pending, setPending] = useState<Rename[] | null>(null);
  const [saving, startSaving] = useTransition();
  const [saved, setSaved] = useState(false);
  const dirty = !saved && JSON.stringify(rows.map(strip)) !== JSON.stringify(areas);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const countFor = (name: string) => projects.filter((p) => p.area === name.trim()).length;
  const problems = rows.map((r) =>
    !r.name.trim() ? "Enter a name" : !isValidSlug(r.slug) ? "Enter a valid slug" : rows.some((o) => o !== r && o.slug === r.slug) ? "Duplicate slug" : rows.some((o) => o !== r && o.name.trim() === r.name.trim()) ? "Duplicate name" : null,
  );

  /** Renamed areas whose old name projects still use. */
  const renames = (): Rename[] =>
    rows
      .filter((r) => r._from !== null && r._from !== r.name.trim())
      .map((r) => ({ from: r._from!, to: r.name.trim(), projects: projects.filter((p) => p.area === r._from) }))
      .filter((x) => x.projects.length > 0);

  const commit = (updates: { slug: string; area: string }[]) =>
    startSaving(async () => {
      const r = await saveAreas({ areas: rows.map(strip), sha, projectUpdates: updates });
      if (!r.ok) return toast.error(r.error);
      setPending(null);
      setSaved(true);
      const n = r.updatedProjects.length;
      toast.success(`Saved ${r.areas.length} area${r.areas.length === 1 ? "" : "s"}${n ? ` and updated ${n} project${n === 1 ? "" : "s"}` : ""}`);
      if (r.skippedProjects.length) toast.error(`Not found any more: ${r.skippedProjects.join(", ")}`);
      router.refresh();
    });

  const save = () => {
    const i = problems.findIndex(Boolean);
    if (i !== -1) return toast.error(`Area ${i + 1}: ${problems[i]}`);
    const pendingRenames = renames();
    if (pendingRenames.length) setPending(pendingRenames);
    else commit([]);
  };

  return (
    <>
      <PageHeader
        title="Areas"
        description="Neighbourhoods on the home page, in this order. The project count is derived: projects whose “area” equals the name."
        actions={
          <>
            <Button icon={<RotateCcw size={14} />} disabled={!dirty || saving} onClick={() => setRows(toRows(areas))}>
              Reset
            </Button>
            <Button variant="primary" icon={<Save size={14} />} loading={saving} disabled={!dirty} onClick={save}>
              Save
            </Button>
          </>
        }
      />
      <ListEditor<Row>
        items={rows}
        onChange={setRows}
        itemKey={(r) => r._key}
        disabled={saving}
        addLabel="Add area"
        removeLabel={(r) => r.name || "area"}
        onAdd={() => setRows([...rows, { _key: `${uid}-${++seq.current}`, _from: null, slug: "", name: "", image: "" }])}
        empty={
          <span className="inline-flex items-center gap-2">
            <MapPin size={14} /> No areas yet
          </span>
        }
        renderItem={(r, i, { update }) => {
          const count = countFor(r.name);
          const renamed = r._from !== null && r._from !== r.name.trim();
          const oldCount = renamed ? countFor(r._from!) : 0;
          return (
            <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
              <div className="min-w-0 overflow-hidden">
                <ImagePicker value={r.image || null} onChange={(image) => update({ ...r, image: image ?? "" })} aspect="video" label="Photo" allowClear={false} />
              </div>
              <div className="grid gap-3">
                <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                  <Field label="Name" htmlFor={`${r._key}-name`} required error={problems[i] === "Enter a name" || problems[i] === "Duplicate name" ? problems[i] : null} hint={renamed && oldCount ? `${oldCount} project${oldCount === 1 ? "" : "s"} still say “${r._from}”; Save offers to update them.` : undefined}>
                    <Input id={`${r._key}-name`} value={r.name} onChange={(e) => update({ ...r, name: e.target.value })} placeholder="Exactly as the projects' area field" />
                  </Field>
                  <Field label="Projects" hint="Derived">
                    <span className="inline-flex h-8 min-w-16 items-center justify-center rounded-md border border-line bg-paper px-2.5 font-mono text-[13px] text-muted">{count}</span>
                  </Field>
                </div>
                <Field label="Slug" hint="Used in /projects?area=<slug>" error={problems[i] === "Enter a valid slug" || problems[i] === "Duplicate slug" ? problems[i] : null}>
                  <SlugInput value={r.slug} onChange={(slug) => update({ ...r, slug })} from={r.slug === "" ? r.name : undefined} prefix="/projects?area=" name={`slug-${i}`} />
                </Field>
                {!r.image && <p className="text-xs text-red-600">Choose a photo: every area needs one.</p>}
              </div>
            </div>
          );
        }}
      />
      <Dialog
        open={pending !== null}
        onClose={() => (saving ? undefined : setPending(null))}
        title="Update the projects too?"
        description="Projects point at an area by its name. These renamed areas are still used by projects."
        footer={
          <>
            <Button onClick={() => setPending(null)} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={() => commit((pending ?? []).flatMap((x) => x.projects.map((p) => ({ slug: p.slug, area: x.to }))))}>
              Save and update {pending?.reduce((n, x) => n + x.projects.length, 0)} project{pending?.reduce((n, x) => n + x.projects.length, 0) === 1 ? "" : "s"}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 text-[13px]">
          {pending?.map((x) => (
            <div key={x.from}>
              <p className="font-medium">
                “{x.from}” → “{x.to}”
              </p>
              <ul className="mt-1 grid gap-0.5 text-muted">
                {x.projects.map((p) => (
                  <li key={p.slug} className="flex items-center justify-between gap-3">
                    <span className="truncate">{p.name}</span>
                    <span className="shrink-0 font-mono text-[11px]">projects/{p.slug}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="text-xs text-muted">Each project is one more commit after the areas commit. Cancel keeps everything unsaved.</p>
        </div>
      </Dialog>
      <Card className="mt-5" title="How counts work" description="Nothing to save here">
        <p className="text-xs text-muted">
          The site counts the projects whose <span className="font-mono">area</span> field equals the area name exactly, so the name must match what the projects use. Projects without a matching area are not listed under any neighbourhood.
        </p>
      </Card>
    </>
  );
}
