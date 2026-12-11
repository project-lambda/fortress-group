"use client";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { concernPageSchema, type ConcernPage } from "@/lib/schemas";
import { createConcernPage, deleteConcernPage, getConcernPageReferences, saveConcernPage } from "@/server/actions/concerns";
import { Button, Card, Confirm, Dialog, Field, SlugInput, Switch, useToast } from "../ui";
import EditorFrame from "./EditorFrame";
import { ImageField, NumberField, TextField } from "./fields";
import { ParagraphsField } from "./editors/common";
import { errorAt, useDocForm } from "./useDocForm";

/**
 * /admin/pages/concern-pages/[slug]: every field of content/concern-pages/<slug>.json. `mode` "create" starts from a
 * blank document and navigates to the new slug after the first save; the slug is fixed once the file exists.
 */
export default function ConcernPageEditor({ initial, sha, mode }: { initial: ConcernPage; sha: string; mode: "create" | "edit" }) {
  const router = useRouter();
  const toast = useToast();
  const [deleting, setDeleting] = useState<null | { references: string[] }>(null);
  const [checking, setChecking] = useState(false);
  const f = useDocForm<ConcernPage>({
    initial,
    sha,
    schema: concernPageSchema,
    save: async (data, s) => {
      if (mode === "edit") return saveConcernPage(initial.slug, data, s);
      const r = await createConcernPage(data);
      if (r.ok) router.replace(`/admin/pages/concern-pages/${r.data.slug}`);
      return r;
    },
    successMessage: mode === "create" ? "Concern page created" : "Concern page saved",
  });
  const d = f.data;
  const E = f.errors;
  const set = f.patch;
  const title = mode === "create" ? "New concern page" : initial.title;

  const askDelete = async () => {
    setChecking(true);
    try {
      const r = await getConcernPageReferences(initial.slug);
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      setDeleting({ references: r.references });
    } finally {
      setChecking(false);
    }
  };
  const doDelete = async () => {
    const r = await deleteConcernPage(initial.slug, f.sha);
    if (!r.ok) {
      toast.error(r.error);
      return;
    }
    toast.success(`Deleted ${initial.title}`);
    router.push("/admin/pages/concern-pages");
    router.refresh();
  };

  return (
    <EditorFrame
      title={title}
      description={mode === "create" ? "Fill in the page and save to create it." : `/concerns/${initial.slug}`}
      breadcrumbs={[{ label: "Pages", href: "/admin/pages" }, { label: "Concern pages", href: "/admin/pages/concern-pages" }, { label: title }]}
      sitePath={mode === "edit" ? `/concerns/${initial.slug}` : undefined}
      dirty={f.dirty}
      saving={f.saving}
      onSave={f.submit}
      onDiscard={f.discard}
      saveLabel={mode === "create" ? "Create" : "Save"}
      canSave={mode === "create"}
      actions={
        mode === "edit" && (
          <Button variant="danger" icon={<Trash2 size={14} />} loading={checking} onClick={askDelete}>
            Delete
          </Button>
        )
      }
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-5">
          <Card title="Identity">
            <div className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
                <TextField label="Title" value={d.title} onChange={(v) => set({ title: v })} path="title" errors={E} required placeholder="Fortress Holdings Ltd." />
                <TextField label="Short name" value={d.short} onChange={(v) => set({ short: v })} path="short" errors={E} placeholder="Holdings" hint="Used where space is tight" />
              </div>
              <Field label="Address" error={errorAt(E, "slug")} hint={mode === "create" ? "Derived from the title until you edit it" : "The address of an existing page cannot be changed"}>
                <SlugInput value={d.slug} onChange={(slug) => set({ slug })} from={mode === "create" ? d.title : undefined} locked={mode === "edit"} prefix="/concerns/" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Sector" value={d.sector} onChange={(v) => set({ sector: v })} path="sector" errors={E} placeholder="Real estate development" />
                <TextField label="Tagline" value={d.tagline} onChange={(v) => set({ tagline: v })} path="tagline" errors={E} placeholder="Homes built with care." />
              </div>
            </div>
          </Card>
          <Card title="Summary" description="The paragraphs on the page">
            <ParagraphsField label="Paragraphs" value={d.summary} onChange={(v) => set({ summary: v })} path="summary" errors={E} resetKey={f.resetKey} rows={8} />
          </Card>
        </div>
        <div className="grid gap-5 content-start">
          <Card title="Status and order">
            <div className="grid gap-4">
              <Switch checked={d.status === "active"} onChange={(on) => set({ status: on ? "active" : "coming-soon" })} label={d.status === "active" ? "Active" : "Coming soon"} description="Off shows the page with a “coming soon” badge" />
              <NumberField label="Order" value={d.order} onChange={(v) => set({ order: v })} path="order" errors={E} step={1} hint="Lower numbers come first in menus and on /concerns" />
            </div>
          </Card>
          <Card title="Images">
            <div className="grid gap-4">
              <ImageField label="Hero" value={d.hero} onChange={(v) => set({ hero: v ?? "" })} path="hero" errors={E} aspect="video" allowClear={false} required />
              <ImageField label="Logo or card image" value={d.image} onChange={(v) => set({ image: v })} path="image" errors={E} aspect="square" hint="Optional; shown on the /concerns overview" />
            </div>
          </Card>
        </div>
      </div>

      {deleting && deleting.references.length > 0 && (
        <Dialog open onClose={() => setDeleting(null)} title={`Cannot delete ${initial.title}`} size="sm" footer={<Button onClick={() => setDeleting(null)}>Close</Button>}>
          <div className="text-[13px] text-ink/80">
            <p>
              Other content still links to <span className="font-mono text-xs">/concerns/{initial.slug}</span>. Remove those links first:
            </p>
            <ul className="mt-2 list-disc pl-5 font-mono text-xs">
              {deleting.references.map((r) => (
                <li key={r}>content/{r}.json</li>
              ))}
            </ul>
          </div>
        </Dialog>
      )}
      <Confirm open={!!deleting && deleting.references.length === 0} onClose={() => setDeleting(null)} onConfirm={doDelete} danger confirmLabel="Delete" title={`Delete ${initial.title}?`}>
        This removes content/concern-pages/{initial.slug}.json and the page at /concerns/{initial.slug}. Its images stay in the library.
      </Confirm>
    </EditorFrame>
  );
}
