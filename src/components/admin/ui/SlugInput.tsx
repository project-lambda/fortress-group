"use client";
import { Lock, Unlock } from "lucide-react";
import { useEffect, useRef } from "react";
import { SLUG_RE } from "@/lib/schemas/common.ts";
import Input from "./Input";

export const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const isValidSlug = (s: string) => SLUG_RE.test(s);

export interface SlugInputProps {
  value: string;
  onChange: (slug: string) => void;
  /** text to derive the slug from (a title) while the slug is not locked */
  from?: string;
  /** true once the document exists: edits then rename the file, so the field starts locked */
  locked?: boolean;
  onLockedChange?: (locked: boolean) => void;
  /** URL prefix for the preview, e.g. "/projects/" */
  prefix?: string;
  name?: string;
  error?: string | null;
  disabled?: boolean;
}

export default function SlugInput({ value, onChange, from, locked = false, onLockedChange, prefix = "/", name = "slug", error, disabled }: SlugInputProps) {
  const touched = useRef(false);
  useEffect(() => {
    if (!locked && !touched.current && from !== undefined) onChange(slugify(from));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, locked]);
  const invalid = value !== "" && !isValidSlug(value);
  return (
    <div className="grid gap-1">
      <div className="flex items-center gap-1.5">
        <span className="shrink-0 font-mono text-xs text-muted">{prefix}</span>
        <Input
          name={name}
          value={value}
          disabled={disabled || locked}
          invalid={invalid || !!error}
          spellCheck={false}
          autoComplete="off"
          className="font-mono text-xs"
          onChange={(e) => {
            touched.current = true;
            onChange(slugify(e.target.value).replace(/-$/, "") + (e.target.value.endsWith("-") ? "-" : ""));
          }}
          onBlur={(e) => onChange(slugify(e.target.value))}
        />
        {onLockedChange && (
          <button type="button" onClick={() => onLockedChange(!locked)} title={locked ? "Unlock to rename (moves the file)" : "Lock"} className="rounded p-1.5 text-muted hover:bg-black/5 hover:text-ink">
            {locked ? <Lock size={14} /> : <Unlock size={14} />}
          </button>
        )}
      </div>
      {error ? <p className="text-xs text-red-600">{error}</p> : invalid ? <p className="text-xs text-red-600">Lowercase letters, numbers and single hyphens only</p> : null}
    </div>
  );
}
