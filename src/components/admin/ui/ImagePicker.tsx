"use client";
import clsx from "clsx";
import { ImageIcon, Search, Upload, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { listImages, uploadImage } from "@/server/actions/media";
import type { ImageEntry } from "@/server/media";
import { useImageUrl } from "../AdminConfig";
import Button from "./Button";
import Dialog from "./Dialog";
import Input from "./Input";
import { useToast } from "./Toast";

export const MAX_EDGE = 2000;
export const QUALITY = 0.85;

/** Downscale to MAX_EDGE on the longest side; JPEG/WebP at QUALITY; PNG, SVG and GIF keep their format. */
export async function prepareImage(file: File): Promise<{ name: string; base64: string }> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const passthrough = ext === "svg" || ext === "gif";
  const toBase64 = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  if (passthrough) return { name: file.name, base64: await toBase64(file) };

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const isPng = file.type === "image/png" || ext === "png";
  if (scale === 1 && isPng) return { name: file.name, base64: await toBase64(file) };

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const type = isPng ? "image/png" : file.type === "image/webp" ? "image/webp" : "image/jpeg";
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));
  if (!blob) throw new Error("Could not encode the image");
  const outExt = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  return { name: file.name.replace(/\.[^.]+$/, "") + "." + outExt, base64: await toBase64(blob) };
}

export const formatBytes = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export interface ImagePickerProps {
  /** stored value, "/images/<file>" or null */
  value: string | null;
  onChange: (src: string | null) => void;
  /** when set, a hidden input carries the value in the enclosing form */
  name?: string;
  label?: string;
  aspect?: "square" | "video" | "portrait" | "wide";
  allowClear?: boolean;
  disabled?: boolean;
  className?: string;
}

const ASPECT = { square: "aspect-square", video: "aspect-video", portrait: "aspect-[3/4]", wide: "aspect-[21/9]" };

/** Pick from public/images or upload (resized in the browser, committed by the uploadImage action). */
export default function ImagePicker({ value, onChange, name, label = "Choose image", aspect = "video", allowClear = true, disabled, className }: ImagePickerProps) {
  const [open, setOpen] = useState(false);
  const url = useImageUrl();
  return (
    <div className={clsx("grid gap-2", className)}>
      {name && <input type="hidden" name={name} value={value ?? ""} />}
      <div className={clsx("relative overflow-hidden rounded-md border border-line bg-paper", ASPECT[aspect])}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url(value)} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center text-muted">
            <ImageIcon size={22} />
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => setOpen(true)} disabled={disabled} icon={<ImageIcon size={14} />}>
          {value ? "Change" : label}
        </Button>
        {value && allowClear && (
          <Button size="sm" variant="ghost" onClick={() => onChange(null)} disabled={disabled} icon={<X size={14} />}>
            Remove
          </Button>
        )}
        {value && <span className="truncate font-mono text-[11px] text-muted">{value}</span>}
      </div>
      <ImageLibraryDialog
        open={open}
        onClose={() => setOpen(false)}
        selected={value}
        onSelect={(src) => {
          onChange(src);
          setOpen(false);
        }}
      />
    </div>
  );
}

export function ImageLibraryDialog({ open, onClose, selected, onSelect }: { open: boolean; onClose: () => void; selected: string | null; onSelect: (src: string) => void }) {
  const [images, setImages] = useState<ImageEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const url = useImageUrl();
  const toast = useToast();

  useEffect(() => {
    if (!open || images) return;
    listImages().then((r) => (r.ok ? setImages(r.images) : setError(r.error)));
  }, [open, images]);

  const shown = useMemo(() => (images ?? []).filter((i) => i.name.toLowerCase().includes(q.trim().toLowerCase())), [images, q]);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const prepared = await prepareImage(file);
        const r = await uploadImage(prepared);
        if (!r.ok) {
          toast.error(r.error);
          continue;
        }
        setImages((xs) => [r.image, ...(xs ?? []).filter((x) => x.name !== r.image.name)]);
        toast.success(`Uploaded ${r.image.name} (${formatBytes(r.image.size)})`);
        if (files.length === 1) onSelect(r.image.src);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Image library"
      description={images ? `${images.length} files in public/images` : undefined}
      size="xl"
      footer={
        <>
          <span className="mr-auto text-xs text-muted">Uploads are resized to {MAX_EDGE} px and committed to the content branch.</span>
          <Button onClick={onClose}>Close</Button>
        </>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by file name" className="pl-8" />
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
        <Button variant="primary" icon={<Upload size={14} />} loading={uploading} onClick={() => fileRef.current?.click()}>
          Upload
        </Button>
      </div>
      {error && <p className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      {!images && !error && <p className="py-10 text-center text-xs text-muted">Loading library…</p>}
      {images && shown.length === 0 && <p className="py-10 text-center text-xs text-muted">No image matches “{q}”</p>}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
        {shown.map((img) => {
          const active = img.src === selected;
          return (
            <button
              key={img.sha + img.name}
              type="button"
              onClick={() => onSelect(img.src)}
              title={`${img.name} · ${formatBytes(img.size)}`}
              className={clsx("group overflow-hidden rounded-md border bg-paper text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40", active ? "border-brand ring-2 ring-brand/30" : "border-line hover:border-brand/50")}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url(img.src)} alt="" loading="lazy" className="aspect-square w-full object-cover" />
              <span className="block truncate px-1.5 py-1 text-[11px] text-ink/80">{img.name}</span>
            </button>
          );
        })}
      </div>
    </Dialog>
  );
}
