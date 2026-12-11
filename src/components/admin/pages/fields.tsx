"use client";
import { ExternalLink, Save } from "lucide-react";
import { useId, type ReactNode } from "react";
import { useAdminConfig } from "../AdminConfig";
import { Button, Field, ImagePicker, Input, ListEditor, Textarea } from "../ui";
import { errorAt, type FieldErrors } from "./useDocForm";

/** Field + Input (or Textarea when `rows` is set), with the zod error for `path` when `errors` is given. */
export function TextField({
  label, value, onChange, path, errors, hint, required, rows, placeholder, mono, type, inline, className,
}: {
  label: ReactNode;
  value: string;
  onChange: (v: string) => void;
  path?: string;
  errors?: FieldErrors;
  hint?: ReactNode;
  required?: boolean;
  rows?: number;
  placeholder?: string;
  mono?: boolean;
  type?: string;
  inline?: boolean;
  className?: string;
}) {
  const id = useId();
  const error = path && errors ? errorAt(errors, path) : null;
  const cls = mono ? "font-mono text-xs" : undefined;
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error} required={required} inline={inline} className={className}>
      {rows ? (
        <Textarea id={id} rows={rows} value={value} invalid={!!error} placeholder={placeholder} className={cls} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input id={id} type={type} value={value} invalid={!!error} placeholder={placeholder} className={cls} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

/** Field + number Input; empty becomes NaN so the schema reports it. */
export function NumberField({ label, value, onChange, path, errors, hint, step, min, className }: { label: ReactNode; value: number; onChange: (v: number) => void; path?: string; errors?: FieldErrors; hint?: ReactNode; step?: number; min?: number; className?: string }) {
  const id = useId();
  const error = path && errors ? errorAt(errors, path) : null;
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error} className={className}>
      <Input id={id} type="number" inputMode="decimal" step={step} min={min} value={Number.isNaN(value) ? "" : value} invalid={!!error} onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))} />
    </Field>
  );
}

export function ImageField({ label, value, onChange, path, errors, hint, aspect, allowClear, required }: { label: ReactNode; value: string | null; onChange: (v: string | null) => void; path?: string; errors?: FieldErrors; hint?: ReactNode; aspect?: "square" | "video" | "portrait" | "wide"; allowClear?: boolean; required?: boolean }) {
  const error = path && errors ? errorAt(errors, path) : null;
  return (
    <Field label={label} hint={hint} error={error === "Required" ? "Choose an image" : error} required={required}>
      <ImagePicker value={value} onChange={onChange} aspect={aspect} allowClear={allowClear} />
    </Field>
  );
}

export interface HeaderLike {
  eyebrow: string;
  title: string;
  accent: string;
  image: string;
}

/** The header every editorial page shares: eyebrow, title with gold accent, background image. */
export function HeaderFields<T extends HeaderLike>({ data, onChange, errors }: { data: T; onChange: (next: T) => void; errors: FieldErrors }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_minmax(260px,320px)]">
      <div className="grid gap-4">
        <TextField label="Eyebrow" value={data.eyebrow} onChange={(v) => onChange({ ...data, eyebrow: v })} path="eyebrow" errors={errors} hint="Small gold line above the title" />
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <TextField label="Title" value={data.title} onChange={(v) => onChange({ ...data, title: v })} path="title" errors={errors} />
          <TextField label="Accent" value={data.accent} onChange={(v) => onChange({ ...data, accent: v })} path="accent" errors={errors} hint="Shown in gold italics after the title" />
        </div>
      </div>
      <ImageField label="Background image" value={data.image} onChange={(v) => onChange({ ...data, image: v ?? "" })} path="image" errors={errors} aspect="video" allowClear={false} />
    </div>
  );
}

/** ListEditor over plain strings (sister concerns, splash words, responsibilities). Index keys: rows hold one Input only. */
export function StringListEditor({ items, onChange, addLabel, placeholder, errors, path, disabled }: { items: string[]; onChange: (items: string[]) => void; addLabel: string; placeholder?: string; errors?: FieldErrors; path?: string; disabled?: boolean }) {
  return (
    <ListEditor<string>
      items={items}
      onChange={onChange}
      itemKey={(_, i) => `s${i}`}
      addLabel={addLabel}
      onAdd={() => onChange([...items, ""])}
      removeLabel={(s) => (s ? `“${s.slice(0, 30)}”` : "")}
      disabled={disabled}
      renderItem={(item, i, h) => {
        const error = errors && path ? errorAt(errors, `${path}.${i}`) : null;
        return (
          <div className="grid gap-1">
            <Input value={item} placeholder={placeholder} invalid={!!error} onChange={(e) => h.update(e.target.value)} />
            {error && <p className="text-xs text-red-600">{error}</p>}
          </div>
        );
      }}
    />
  );
}

/** "View on site" button: the Vercel preview of the content branch plus a public path. */
export function ViewOnSite({ path, label = "View on site", size }: { path: string; label?: string; size?: "sm" | "md" }) {
  const { previewUrl } = useAdminConfig();
  return (
    <Button href={`${previewUrl}${path}`} target="_blank" size={size} icon={<ExternalLink size={14} />}>
      {label}
    </Button>
  );
}

/** Header Save button, and a sticky bar that slides in while there are unsaved changes. */
export function SaveButton({ dirty, saving, onSave, label = "Save" }: { dirty: boolean; saving: boolean; onSave: () => void; label?: string }) {
  return (
    <Button variant="primary" icon={<Save size={14} />} loading={saving} disabled={!dirty} onClick={onSave}>
      {label}
    </Button>
  );
}

export function SaveBar({ dirty, saving, onSave, onDiscard, label = "Save" }: { dirty: boolean; saving: boolean; onSave: () => void; onDiscard: () => void; label?: string }) {
  if (!dirty) return null;
  return (
    <div className="sticky bottom-0 z-20 -mx-3 mt-5 border-t border-amber-200 bg-amber-50/95 px-3 py-2 backdrop-blur sm:-mx-5 sm:px-5 lg:-mx-8 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-amber-800">Unsaved changes</span>
        <span className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={onDiscard} disabled={saving}>
            Discard
          </Button>
          <Button size="sm" variant="primary" icon={<Save size={14} />} loading={saving} onClick={onSave}>
            {label}
          </Button>
        </span>
      </div>
    </div>
  );
}

/** Skeleton shown behind Suspense while a document loads from GitHub. */
export function FormSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="grid gap-5" aria-busy>
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="rounded-lg border border-line bg-white p-4 shadow-xs">
          <div className="mb-4 h-3.5 w-40 rounded bg-paper" />
          <div className="grid gap-3">
            <div className="h-8 rounded bg-paper" />
            <div className="h-8 w-2/3 rounded bg-paper" />
            <div className="h-20 rounded bg-paper" />
          </div>
        </div>
      ))}
    </div>
  );
}
