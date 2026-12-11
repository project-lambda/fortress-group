"use client";
import clsx from "clsx";
import { Check, Copy, ExternalLink, ImageIcon, Link2, Pencil, Search, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { deleteImage, renameImage, uploadImage } from "@/server/actions/media";
import type { ImageEntry, ImageUsage } from "@/server/media";
import { useImageUrl } from "../AdminConfig";
import { Button, Card, Confirm, Dialog, EmptyState, Field, formatBytes, Input, prepareImage, Tabs, useToast } from "../ui";

export type LibraryImage = ImageEntry & { usages: ImageUsage[] };

type Filter = "all" | "used" | "unused";

function UsageList({ usages }: { usages: ImageUsage[] }) {
  if (usages.length === 0) return <p className="text-xs text-muted">Not used by any page or project.</p>;
  return (
    <ul className="grid gap-1">
      {usages.map((u) => (
        <li key={u.path} className="flex items-center gap-2 text-[13px]">
          <span className="w-24 shrink-0 text-[11px] uppercase tracking-wide text-muted">{u.kind}</span>
          <Link href={u.href} className="truncate text-brand hover:underline">
            {u.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Detail({ image, onClose }: { image: LibraryImage | null; onClose: () => void }) {
  const url = useImageUrl();
  const toast = useToast();
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const inUse = (image?.usages.length ?? 0) > 0;

  const close = () => {
    setRenaming(false);
    setConfirm(false);
    onClose();
  };
  const copy = async () => {
    if (!image) return;
    try {
      await navigator.clipboard.writeText(image.src);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy. Select the path and copy it by hand.");
    }
  };
  const rename = () => {
    if (!image) return;
    start(async () => {
      const r = await renameImage(image.name, newName);
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      toast.success(`Renamed to ${r.image.name}${r.rewritten.length ? `; ${r.rewritten.length} reference${r.rewritten.length === 1 ? "" : "s"} updated` : ""}`);
      close();
    });
  };
  const remove = async () => {
    if (!image) return;
    const r = await deleteImage(image.name);
    if (!r.ok) {
      toast.error(r.error);
      return;
    }
    toast.success(`Deleted ${image.name}`);
    close();
  };

  return (
    <Dialog
      open={!!image}
      onClose={close}
      title={image?.name ?? ""}
      description={image ? `${formatBytes(image.size)} · public/images` : undefined}
      size="lg"
      footer={
        <>
          <Button variant="danger" icon={<Trash2 size={14} />} disabled={inUse || pending} title={inUse ? "Remove it from the pages and projects that use it first" : undefined} onClick={() => setConfirm(true)}>
            Delete
          </Button>
          <span className="mr-auto" />
          <Button onClick={close}>Close</Button>
        </>
      }
    >
      {image && (
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_280px]">
          <div className="grid place-items-center overflow-hidden rounded-md border border-line bg-paper">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url(image.src)} alt={image.name} className="max-h-[55vh] w-full object-contain" />
          </div>
          <div className="grid content-start gap-4">
            <Field label="Path" hint="As stored in content">
              <div className="flex items-center gap-1.5">
                <Input value={image.src} readOnly className="font-mono text-xs" onFocus={(e) => e.target.select()} />
                <Button size="sm" onClick={copy} icon={copied ? <Check size={14} /> : <Copy size={14} />} aria-label="Copy path">
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
            </Field>
            <div>
              <p className="mb-1 text-xs font-medium text-ink/80">Used in</p>
              <UsageList usages={image.usages} />
            </div>
            <div>
              <p className="mb-1 text-xs font-medium text-ink/80">Rename</p>
              {renaming ? (
                <form
                  className="grid gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    rename();
                  }}
                >
                  <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={image.name} autoFocus spellCheck={false} className="font-mono text-xs" />
                  <p className="text-[11px] text-muted">
                    Lower-cased to kebab-case, keeps .{image.name.split(".").pop()}. {inUse ? `The ${image.usages.length} reference${image.usages.length === 1 ? "" : "s"} above are rewritten in the same commit.` : ""}
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="primary" type="submit" loading={pending} disabled={!newName.trim()}>
                      Rename
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setRenaming(false)} disabled={pending}>
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <Button
                  size="sm"
                  icon={<Pencil size={14} />}
                  onClick={() => {
                    setNewName(image.name.replace(/\.[^.]+$/, ""));
                    setRenaming(true);
                  }}
                >
                  Rename file
                </Button>
              )}
            </div>
            <a href={url(image.src)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-brand hover:underline">
              <ExternalLink size={12} /> Open full size
            </a>
            {inUse && <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Deleting is blocked while the pages and projects above still use this image.</p>}
          </div>
        </div>
      )}
      <Confirm open={confirm} onClose={() => setConfirm(false)} onConfirm={remove} danger confirmLabel="Delete image" title={`Delete ${image?.name}?`}>
        This removes <span className="font-mono text-xs">public/images/{image?.name}</span> from the content branch. No page or project uses it.
      </Confirm>
    </Dialog>
  );
}

export default function MediaLibrary({ images }: { images: LibraryImage[] }) {
  const router = useRouter();
  const toast = useToast();
  const url = useImageUrl();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number; current: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const counts = useMemo(() => ({ all: images.length, used: images.filter((i) => i.usages.length).length, unused: images.filter((i) => !i.usages.length).length }), [images]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return images.filter((i) => (filter === "all" || (filter === "used") === i.usages.length > 0) && (!needle || i.name.toLowerCase().includes(needle)));
  }, [images, q, filter]);
  const selectedImage = images.find((i) => i.name === selected) ?? null;
  const totalBytes = useMemo(() => images.reduce((s, i) => s + i.size, 0), [images]);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    let ok = 0;
    try {
      for (const [i, file] of list.entries()) {
        setProgress({ done: i, total: list.length, current: file.name });
        try {
          const r = await uploadImage(await prepareImage(file));
          if (!r.ok) toast.error(`${file.name}: ${r.error}`);
          else {
            ok++;
            toast.success(`Uploaded ${r.image.name} (${formatBytes(r.image.size)})`);
          }
        } catch (e) {
          toast.error(`${file.name}: ${e instanceof Error ? e.message : "upload failed"}`);
        }
      }
      setProgress({ done: list.length, total: list.length, current: "" });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
      if (ok) router.refresh();
      window.setTimeout(() => setProgress(null), 600);
    }
  };

  return (
    <Card padded={false}>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        <div className="relative min-w-48 flex-1">
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by file name" aria-label="Search images" className="pl-8!" />
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
        <Button variant="primary" icon={<Upload size={14} />} loading={!!progress} onClick={() => fileRef.current?.click()}>
          {progress ? `Uploading ${Math.min(progress.done + 1, progress.total)}/${progress.total}` : "Upload"}
        </Button>
      </div>
      {progress && (
        <div className="border-b border-line px-3 py-2">
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span className="truncate">{progress.current ? `Resizing and committing ${progress.current}…` : "Done"}</span>
            <span>
              {progress.done}/{progress.total}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper">
            <div className="h-full bg-brand transition-[width]" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
          </div>
        </div>
      )}
      <Tabs
        className="px-2"
        value={filter}
        onChange={(id) => setFilter(id as Filter)}
        tabs={[
          { id: "all", label: "All", count: counts.all },
          { id: "used", label: "In use", count: counts.used },
          { id: "unused", label: "Unused", count: counts.unused },
        ]}
      />
      <div className="p-3">
        {shown.length === 0 ? (
          <EmptyState icon={<ImageIcon size={18} />} title={q ? `No image matches “${q}”` : filter === "unused" ? "Every image is in use" : "No images yet"} description={q ? undefined : "Upload JPG, PNG or WebP files; they are resized to 2000 px and committed to the content branch."} />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {shown.map((img) => {
              const used = img.usages.length > 0;
              return (
                <li key={img.name}>
                  <button
                    type="button"
                    onClick={() => setSelected(img.name)}
                    className="group block w-full overflow-hidden rounded-md border border-line bg-white text-left shadow-xs transition hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url(img.src)} alt="" loading="lazy" className="aspect-square w-full bg-paper object-cover" />
                    <div className="px-2 py-1.5">
                      <p className="truncate text-xs font-medium" title={img.name}>
                        {img.name}
                      </p>
                      <p className="mt-0.5 flex items-center justify-between text-[11px] text-muted">
                        <span>{formatBytes(img.size)}</span>
                        <span className={clsx("inline-flex items-center gap-1 rounded-full px-1.5", used ? "bg-brand-light text-brand-dark" : "bg-amber-50 text-amber-700")}>
                          <Link2 size={10} />
                          {used ? `${img.usages.length} use${img.usages.length === 1 ? "" : "s"}` : "Unused"}
                        </span>
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <p className="border-t border-line px-3 py-2 text-[11px] text-muted">
        {shown.length} of {images.length} files · {formatBytes(totalBytes)} in public/images. Usage counts come from every content file on the branch.
      </p>
      <Detail image={selectedImage} onClose={() => setSelected(null)} />
    </Card>
  );
}
