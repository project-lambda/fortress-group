"use client";
import clsx from "clsx";
import { Copy, ExternalLink, RefreshCw, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { PROJECT_STATUSES, projectSchema, type Project, type ProjectStatus } from "@/lib/schemas";
import { createProject, deleteProject, duplicateProject, projectDeleteImpact, updateProject, type ActionFailure } from "@/server/actions/projects";
import { useAdminConfig } from "../AdminConfig";
import { Button, Card, Confirm, Field, ImagePicker, Input, PageHeader, Select, SlugInput, Switch, Textarea, useToast } from "../ui";
import GalleryManager from "./GalleryManager";
import MapPin from "./MapPin";
import ParsedSpecs from "./ParsedSpecs";

export interface ProjectEditorProps {
  mode: "new" | "edit";
  initial: Project;
  /** blob sha of the loaded file; null for a new project */
  sha: string | null;
  /** names from content/areas.json */
  areas: string[];
  statusLabels: Record<ProjectStatus, string>;
}

const CUSTOM = "__custom__";
const same = (a: Project, b: Project) => JSON.stringify(a) === JSON.stringify(b);

function zodFields(data: Project): Record<string, string> | null {
  const r = projectSchema.safeParse(data);
  if (r.success) return null;
  const fields: Record<string, string> = {};
  for (const i of r.error.issues) {
    const key = String(i.path[0] ?? "");
    if (key && !fields[key]) fields[key] = i.message;
  }
  return fields;
}

export default function ProjectEditor({ mode, initial, sha: initialSha, areas, statusLabels }: ProjectEditorProps) {
  const router = useRouter();
  const toast = useToast();
  const { previewUrl } = useAdminConfig();

  const [draft, setDraft] = useState<Project>(initial);
  const [saved, setSaved] = useState<Project>(initial);
  const [sha, setSha] = useState<string | null>(initialSha);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [conflict, setConflict] = useState<string | null>(null);
  const [slugLocked, setSlugLocked] = useState(mode === "edit");
  const [customArea, setCustomArea] = useState(() => !!initial.area && !areas.includes(initial.area));
  const [latText, setLatText] = useState(String(initial.lat));
  const [lngText, setLngText] = useState(String(initial.lng));
  const [descText, setDescText] = useState(initial.description.join("\n"));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [impact, setImpact] = useState<{ name: string; images: string[]; unusedImages: string[] } | null>(null);
  const [saving, startSave] = useTransition();
  const [busy, startBusy] = useTransition();

  const dirty = useMemo(() => !same(draft, saved), [draft, saved]);
  const isNew = mode === "new";

  const patch = (p: Partial<Project>) => {
    setDraft((d) => ({ ...d, ...p }));
    setErrors((e) => {
      const next = { ...e };
      for (const k of Object.keys(p)) delete next[k];
      return next;
    });
  };
  const setCoords = (lat: number, lng: number) => {
    patch({ lat, lng });
    setLatText(String(lat));
    setLngText(String(lng));
  };

  // Leaving with unsaved changes asks first: reload/close through beforeunload, in-app links through a capture listener.
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a || a.getAttribute("target") === "_blank") return;
      if (!window.confirm("You have unsaved changes. Leave this page without saving?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const failed = (r: ActionFailure) => {
    if (r.code === "conflict") setConflict(r.error);
    if (r.fields) setErrors(r.fields);
    toast.error(r.error);
  };

  const save = () => {
    const fields = zodFields(draft);
    if (fields) {
      setErrors(fields);
      toast.error("Some fields need attention");
      return;
    }
    startSave(async () => {
      if (isNew) {
        const r = await createProject(draft);
        if (!r.ok) return failed(r);
        setSha(r.sha);
        setSaved(draft);
        toast.success(`Created ${draft.name}`);
        router.replace(`/admin/projects/${r.slug}`);
        return;
      }
      const r = await updateProject({ slug: saved.slug, sha: sha ?? "", data: draft });
      if (!r.ok) return failed(r);
      setSha(r.sha);
      setSaved(draft);
      if (r.renamed) {
        toast.success(`Saved and renamed to ${r.slug}${r.rewritten.length ? `; ${r.rewritten.length} reference${r.rewritten.length === 1 ? "" : "s"} updated` : ""}`);
        router.replace(`/admin/projects/${r.slug}`);
      } else {
        toast.success("Saved");
      }
    });
  };

  const duplicate = () =>
    startBusy(async () => {
      const r = await duplicateProject(saved.slug);
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      toast.success(`Duplicated as ${r.slug}`);
      router.push(`/admin/projects/${r.slug}`);
    });

  const openDelete = () => {
    setImpact(null);
    setConfirmDelete(true);
    projectDeleteImpact(saved.slug).then((r) => (r.ok ? setImpact({ name: r.name, images: r.images, unusedImages: r.unusedImages }) : toast.error(r.error)));
  };
  const remove = async () => {
    const r = await deleteProject(saved.slug);
    if (!r.ok) {
      toast.error(r.error);
      return;
    }
    setSaved(draft); // nothing left to guard
    toast.success(`Deleted ${saved.name}`);
    router.push("/admin/projects");
  };

  const siteUrl = `${previewUrl.replace(/\/$/, "")}/projects/${saved.slug}`;
  const areaOptions = [...areas.map((a) => ({ value: a, label: a })), { value: CUSTOM, label: "Other (type a name)…" }];
  const areaValue = customArea ? CUSTOM : draft.area ?? "";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="pb-16"
    >
      <PageHeader
        breadcrumbs={[{ label: "Projects", href: "/admin/projects" }, { label: isNew ? "New project" : saved.name }]}
        title={isNew ? "New project" : saved.name}
        description={isNew ? "Fill in the details and save to create content/projects/<slug>.json." : `content/projects/${saved.slug}.json`}
        actions={
          <>
            {!isNew && (
              <Button href={siteUrl} target="_blank" icon={<ExternalLink size={14} />}>
                View on site
              </Button>
            )}
            {!isNew && (
              <Button onClick={duplicate} loading={busy} icon={<Copy size={14} />}>
                Duplicate
              </Button>
            )}
            {!isNew && (
              <Button variant="danger" onClick={openDelete} icon={<Trash2 size={14} />}>
                Delete
              </Button>
            )}
            <Button type="submit" variant="primary" loading={saving} disabled={!!conflict} icon={<Save size={14} />}>
              {isNew ? "Create project" : "Save"}
            </Button>
          </>
        }
      />

      {conflict && (
        <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
          <span className="flex-1">{conflict}</span>
          <Button size="sm" icon={<RefreshCw size={14} />} onClick={() => window.location.reload()}>
            Reload
          </Button>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <div className="grid gap-5">
          <Card title="Details">
            <div className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
                <Field label="Name" htmlFor="p-name" required error={errors.name} hint="Shown in cards, the map and the menu">
                  <Input id="p-name" value={draft.name} onChange={(e) => patch({ name: e.target.value })} invalid={!!errors.name} autoFocus={isNew} />
                </Field>
                <Field label="Status" htmlFor="p-status" error={errors.status}>
                  <Select id="p-status" value={draft.status} onChange={(e) => patch({ status: e.target.value as ProjectStatus })} options={PROJECT_STATUSES.map((s) => ({ value: s, label: statusLabels[s] }))} />
                </Field>
              </div>
              <Field label="Title" htmlFor="p-title" required error={errors.title} hint="Long form for the browser tab and search engines, e.g. “Fortress Elysium | 2850 SFT. | Jolshiri Abashon”">
                <Input id="p-title" value={draft.title} onChange={(e) => patch({ title: e.target.value })} invalid={!!errors.title} />
              </Field>
              <Field label="Slug" error={errors.slug} hint={isNew ? "Derived from the name until you edit it" : "Unlock to rename: the file moves and links to /projects/<slug> are rewritten in the same commit"}>
                <SlugInput value={draft.slug} onChange={(slug) => patch({ slug })} from={isNew ? draft.name : undefined} prefix="/projects/" locked={slugLocked} onLockedChange={setSlugLocked} error={errors.slug} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_7rem_10rem] sm:items-start">
                <Field label="Area" htmlFor="p-area" error={errors.area} hint="Pick one of the areas in Areas, or type another name">
                  <div className="grid gap-2">
                    <Select
                      id="p-area"
                      value={areaValue}
                      placeholder="No area"
                      options={areaOptions}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === CUSTOM) {
                          setCustomArea(true);
                          patch({ area: draft.area && !areas.includes(draft.area) ? draft.area : "" });
                        } else {
                          setCustomArea(false);
                          patch({ area: v || null });
                        }
                      }}
                    />
                    {customArea && <Input value={draft.area ?? ""} placeholder="Area name" onChange={(e) => patch({ area: e.target.value })} onBlur={(e) => !e.target.value.trim() && patch({ area: null })} />}
                  </div>
                </Field>
                <Field label="Size (sft)" htmlFor="p-size" error={errors.size}>
                    <Input id="p-size" type="number" min={0} step={1} inputMode="numeric" value={draft.size ?? ""} onChange={(e) => patch({ size: e.target.value === "" ? null : Number(e.target.value) })} invalid={!!errors.size} />
                </Field>
                <Field label="Date" htmlFor="p-date" required error={errors.date}>
                    <Input id="p-date" type="date" value={draft.date} onChange={(e) => patch({ date: e.target.value })} invalid={!!errors.date} />
                </Field>
              </div>
            </div>
          </Card>

          <Card title="Description" description="One line per fact or paragraph, as on the project page. Fact lines (“Flat Area- 2850 SFT”, “Apartment Type- G+M+8”) and amenity names are recognised automatically.">
            <div className="grid gap-4 xl:grid-cols-2">
              <div className="grid gap-1">
                <Textarea
                  rows={16}
                  value={descText}
                  placeholder={"Project Name: Fortress …\nAddress- …\nApartment Type- G+M+8\nFlat Area- 2850 SFT"}
                  spellCheck={false}
                  onChange={(e) => {
                    setDescText(e.target.value);
                    patch({ description: e.target.value.split("\n").map((l) => l.trim()).filter(Boolean) });
                  }}
                />
                <p className="text-right text-[11px] text-muted">
                  {draft.description.length} line{draft.description.length === 1 ? "" : "s"}
                </p>
              </div>
              <div className="rounded-md border border-line bg-paper/60 p-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Parsed specs</p>
                <ParsedSpecs project={draft} />
              </div>
            </div>
            {errors.description && <p className="mt-2 text-xs text-red-600">{errors.description}</p>}
          </Card>

          <Card title="Location" description="Drag the pin or click the map; the coordinates can also be typed.">
            <div className="grid gap-4">
              <MapPin lat={draft.lat} lng={draft.lng} geo={draft.geo} onChange={setCoords} />
              <div className="grid gap-4 sm:grid-cols-3 sm:items-start">
                <Field label="Latitude" htmlFor="p-lat" error={errors.lat}>
                  <Input
                    id="p-lat"
                    type="number"
                    step="any"
                    value={latText}
                    invalid={!!errors.lat || !Number.isFinite(parseFloat(latText))}
                    onChange={(e) => {
                      setLatText(e.target.value);
                      const n = parseFloat(e.target.value);
                      if (Number.isFinite(n)) patch({ lat: n });
                    }}
                  />
                </Field>
                <Field label="Longitude" htmlFor="p-lng" error={errors.lng}>
                  <Input
                    id="p-lng"
                    type="number"
                    step="any"
                    value={lngText}
                    invalid={!!errors.lng || !Number.isFinite(parseFloat(lngText))}
                    onChange={(e) => {
                      setLngText(e.target.value);
                      const n = parseFloat(e.target.value);
                      if (Number.isFinite(n)) patch({ lng: n });
                    }}
                  />
                </Field>
                <Field label="Precision" error={errors.geo} hint={draft.geo === "approx" ? "Shown with an “approx. location” note" : "Pin is on the plot"}>
                  <div role="radiogroup" className="inline-flex rounded-md border border-line bg-white p-0.5">
                    {(["exact", "approx"] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        role="radio"
                        aria-checked={draft.geo === g}
                        onClick={() => patch({ geo: g })}
                        className={clsx("h-6 rounded px-2.5 text-xs font-medium transition", draft.geo === g ? "bg-brand text-white" : "text-muted hover:text-ink")}
                      >
                        {g === "exact" ? "Exact" : "Approximate"}
                      </button>
                    ))}
                  </div>
                </Field>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid gap-5 self-start">
          <Card title="Publishing">
            <div className="grid gap-4">
              <Switch checked={draft.featured} onChange={(featured) => patch({ featured })} label="Featured" description="Shown in the home-page scroller (needs a cover image)" />
              <div className="grid grid-cols-2 gap-4 items-start">
                <Field label="Order" htmlFor="p-order" error={errors.order} hint="Lower comes first">
                  <Input id="p-order" type="number" step={1} value={draft.order} onChange={(e) => patch({ order: e.target.value === "" ? 0 : Number(e.target.value) })} invalid={!!errors.order} />
                </Field>
                <Field label="Id" htmlFor="p-id" hint={isNew ? "Assigned on create" : "Read-only"}>
                  <Input id="p-id" value={draft.id} readOnly disabled className="font-mono" />
                </Field>
              </div>
            </div>
          </Card>
          <Card title="Cover image">
            <ImagePicker value={draft.image} onChange={(image) => patch({ image })} aspect="video" />
            {errors.image && <p className="mt-2 text-xs text-red-600">{errors.image}</p>}
          </Card>
          <Card title="Gallery" description="Shown on the project page in this order.">
            <GalleryManager items={draft.gallery} cover={draft.image} onChange={(gallery) => patch({ gallery })} onUseAsCover={(image) => patch({ image })} />
            {errors.gallery && <p className="mt-2 text-xs text-red-600">{errors.gallery}</p>}
          </Card>
        </div>
      </div>

      {dirty && !conflict && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
          <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-line bg-white py-1.5 pl-4 pr-1.5 text-[13px] shadow-lg">
            <span className="text-muted">Unsaved changes</span>
            <Button size="sm" variant="primary" type="submit" loading={saving} icon={<Save size={14} />}>
              {isNew ? "Create" : "Save"}
            </Button>
          </div>
        </div>
      )}

      <Confirm open={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={remove} danger confirmLabel="Delete project" title={`Delete ${impact?.name ?? saved.name}?`}>
        <p>
          This removes <span className="font-mono text-xs">content/projects/{saved.slug}.json</span> from the site. Images stay in the library.
        </p>
        {impact === null ? (
          <p className="mt-2 text-xs text-muted">Checking which images would become unused…</p>
        ) : impact.unusedImages.length ? (
          <div className="mt-2">
            <p className="text-xs text-muted">
              {impact.unusedImages.length} of its {impact.images.length} image{impact.images.length === 1 ? "" : "s"} would no longer be used anywhere:
            </p>
            <ul className="mt-1 max-h-32 overflow-y-auto font-mono text-[11px]">
              {impact.unusedImages.map((src) => (
                <li key={src}>{src.replace(/^\/images\//, "")}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-2 text-xs text-muted">{impact.images.length ? "All of its images are also used elsewhere." : "It has no images."}</p>
        )}
      </Confirm>
    </form>
  );
}
