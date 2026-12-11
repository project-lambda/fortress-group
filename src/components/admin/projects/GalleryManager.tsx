"use client";
import { ImageIcon, Star, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { uploadImage } from "@/server/actions/media";
import { useImageUrl } from "../AdminConfig";
import { Button, formatBytes, ImageLibraryDialog, ListEditor, prepareImage, useToast } from "../ui";

export interface GalleryManagerProps {
  items: string[];
  cover: string | null;
  onChange: (items: string[]) => void;
  onUseAsCover: (src: string) => void;
  disabled?: boolean;
}

/** Gallery of "/images/<file>" paths: add from the library or upload, drag to reorder, remove, promote to cover. */
export default function GalleryManager({ items, cover, onChange, onUseAsCover, disabled }: GalleryManagerProps) {
  const [library, setLibrary] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const url = useImageUrl();
  const toast = useToast();

  const add = (src: string) => {
    if (items.includes(src)) {
      toast.info("Already in the gallery");
      return;
    }
    onChange([...items, src]);
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    setProgress({ done: 0, total: list.length });
    const added: string[] = [];
    try {
      for (const [i, file] of list.entries()) {
        try {
          const r = await uploadImage(await prepareImage(file));
          if (!r.ok) toast.error(`${file.name}: ${r.error}`);
          else {
            added.push(r.image.src);
            toast.success(`Uploaded ${r.image.name} (${formatBytes(r.image.size)})`);
          }
        } catch (e) {
          toast.error(`${file.name}: ${e instanceof Error ? e.message : "upload failed"}`);
        }
        setProgress({ done: i + 1, total: list.length });
      }
      if (added.length) onChange([...items, ...added.filter((s) => !items.includes(s))]);
    } finally {
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="grid gap-3">
      <ListEditor<string>
        items={items}
        onChange={onChange}
        itemKey={(src, i) => `${i}:${src}`}
        disabled={disabled || !!progress}
        empty="No gallery images yet. Add some from the library or upload new ones."
        removeLabel={(src) => src.replace(/^\/images\//, "")}
        renderItem={(src) => {
          const isCover = src === cover;
          return (
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url(src)} alt="" loading="lazy" className="h-12 w-20 shrink-0 rounded border border-line object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-[11px]">{src}</p>
                {isCover ? (
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-brand-light px-2 py-0.5 text-[11px] text-brand-dark">
                    <Star size={10} className="fill-current" /> Cover image
                  </span>
                ) : (
                  <button type="button" disabled={disabled} onClick={() => onUseAsCover(src)} className="mt-1 text-[11px] text-brand hover:underline disabled:opacity-50">
                    Use as cover
                  </button>
                )}
              </div>
            </div>
          );
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" icon={<ImageIcon size={14} />} onClick={() => setLibrary(true)} disabled={disabled || !!progress}>
          Add from library
        </Button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
        <Button size="sm" icon={<Upload size={14} />} onClick={() => fileRef.current?.click()} loading={!!progress} disabled={disabled}>
          {progress ? `Uploading ${progress.done}/${progress.total}` : "Upload"}
        </Button>
        <span className="text-[11px] text-muted">
          {items.length} image{items.length === 1 ? "" : "s"}
        </span>
      </div>
      <ImageLibraryDialog
        open={library}
        onClose={() => setLibrary(false)}
        selected={null}
        onSelect={(src) => {
          add(src);
          setLibrary(false);
        }}
      />
    </div>
  );
}
