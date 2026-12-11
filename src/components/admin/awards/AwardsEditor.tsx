"use client";
import { Award as AwardIcon, RotateCcw, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import type { Award } from "@/lib/schemas";
import { saveAwards } from "@/server/actions/awards";
import { Button, Field, ImagePicker, Input, ListEditor, PageHeader, SlugInput, Textarea, isValidSlug, useToast } from "../ui";

/** A list row keeps a client-only key so the slug can be edited without remounting the row. */
interface Row extends Award {
  _key: string;
}

const strip = ({ _key, ...a }: Row): Award => {
  void _key;
  return a.year === undefined ? { slug: a.slug, title: a.title, image: a.image, description: a.description } : a;
};
const toRows = (awards: Award[]): Row[] => awards.map((a, i) => ({ ...a, _key: `${a.slug}-${i}` }));

export default function AwardsEditor({ awards, sha }: { awards: Award[]; sha: string | null }) {
  const router = useRouter();
  const toast = useToast();
  const seq = useRef(0);
  const uid = useId();
  const [rows, setRows] = useState<Row[]>(() => toRows(awards));
  const [saving, startSaving] = useTransition();
  const [saved, setSaved] = useState(false);
  const dirty = !saved && JSON.stringify(rows.map(strip)) !== JSON.stringify(awards);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const problems = rows.map((r) => (!r.title.trim() ? "Enter a title" : !isValidSlug(r.slug) ? "Enter a valid slug" : rows.some((o) => o !== r && o.slug === r.slug) ? "Duplicate slug" : null));

  const save = () =>
    startSaving(async () => {
      const i = problems.findIndex(Boolean);
      if (i !== -1) return toast.error(`Award ${i + 1}: ${problems[i]}`);
      const r = await saveAwards({ awards: rows.map(strip), sha });
      if (!r.ok) return toast.error(r.error);
      setSaved(true);
      toast.success(`Saved ${r.awards.length} award${r.awards.length === 1 ? "" : "s"}`);
      router.refresh();
    });

  return (
    <>
      <PageHeader
        title="Awards"
        description="Logos and certifications on the home page and /about/awards, in this order. Save writes content/awards.json in one commit."
        actions={
          <>
            <Button icon={<RotateCcw size={14} />} disabled={!dirty || saving} onClick={() => setRows(toRows(awards))}>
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
        addLabel="Add award"
        removeLabel={(r) => r.title || "award"}
        onAdd={() => setRows([...rows, { _key: `${uid}-${++seq.current}`, slug: "", title: "", image: null, description: "" }])}
        empty={
          <span className="inline-flex items-center gap-2">
            <AwardIcon size={14} /> No awards yet
          </span>
        }
        renderItem={(r, i, { update }) => (
          <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
            {/* min-w-0 + overflow-hidden keep the picker inside its 140px track (its file-name caption would otherwise widen it) */}
            <div className="min-w-0 overflow-hidden">
              <ImagePicker value={r.image} onChange={(image) => update({ ...r, image })} aspect="square" label="Logo" />
            </div>
            <div className="grid gap-3">
              <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
                <Field label="Title" htmlFor={`${r._key}-title`} required error={problems[i] === "Enter a title" ? problems[i] : null}>
                  <Input id={`${r._key}-title`} value={r.title} onChange={(e) => update({ ...r, title: e.target.value })} placeholder="e.g. ISO Certified Company" />
                </Field>
                <Field label="Year" htmlFor={`${r._key}-year`} hint="Optional">
                  <Input
                    id={`${r._key}-year`}
                    type="number"
                    inputMode="numeric"
                    min={1900}
                    max={2100}
                    value={r.year ?? ""}
                    onChange={(e) => {
                      const v = e.target.value.trim();
                      const next = { ...r };
                      if (v === "") delete next.year;
                      else next.year = Number(v);
                      update(next);
                    }}
                  />
                </Field>
              </div>
              <Field label="Slug" error={problems[i] && problems[i] !== "Enter a title" ? problems[i] : null}>
                <SlugInput value={r.slug} onChange={(slug) => update({ ...r, slug })} from={r.slug === "" ? r.title : undefined} prefix="awards/" name={`slug-${i}`} />
              </Field>
              <Field label="Description" htmlFor={`${r._key}-desc`} hint="Shown under the title on /about/awards; leave empty for a logo-only tile.">
                <Textarea id={`${r._key}-desc`} rows={3} value={r.description} onChange={(e) => update({ ...r, description: e.target.value })} />
              </Field>
            </div>
          </div>
        )}
      />
    </>
  );
}
