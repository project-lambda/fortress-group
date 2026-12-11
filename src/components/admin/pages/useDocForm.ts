"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "../ui";

export interface FieldIssue {
  path: string;
  message: string;
}
export type SaveResult<T> = { ok: true; sha: string; commitSha: string; data: T } | { ok: false; error: string; issues?: FieldIssue[] };
/** dotted path -> message, e.g. { "socials.facebook": "Invalid url", "stats.2.value": "Expected number" } */
export type FieldErrors = Record<string, string>;

/** zod's default wording for an empty required string, in plain words. */
const friendly = (message: string) => (/^Too small: expected string to have >=1 character/.test(message) ? "Required" : message);

export const errorsFromIssues = (issues: { path: PropertyKey[] | string; message: string }[]): FieldErrors => {
  const out: FieldErrors = {};
  for (const i of issues) {
    const key = typeof i.path === "string" ? i.path : i.path.map(String).join(".");
    if (!(key in out)) out[key] = friendly(i.message);
  }
  return out;
};

/** The error for a field, or for any field below it (so a list row can show its first nested error). */
export const errorAt = (errors: FieldErrors, path: string): string | null => errors[path] ?? null;
export const hasErrorUnder = (errors: FieldErrors, prefix: string) => Object.keys(errors).some((k) => k === prefix || k.startsWith(prefix + "."));

/** What the hook needs from a zod schema (so form state may carry extra client-only keys, e.g. `_id`). */
export interface SchemaLike<Out> {
  safeParse(data: unknown): { success: true; data: Out } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } };
}

export interface DocFormOptions<T, Out> {
  initial: T;
  sha: string;
  schema: SchemaLike<Out>;
  /** the server action; `sha` is the blob sha from the last read or save */
  save: (data: Out, sha: string) => Promise<SaveResult<Out>>;
  successMessage?: string;
}

/**
 * State of one editable content document: data, dirty flag against the last saved copy, per-field zod errors, the
 * current blob sha, and a submit that validates in the browser first and then commits through the server action.
 * List rows may carry a client-only `_id` key; zod strips unknown keys so it never reaches the file.
 */
export function useDocForm<T, Out = T>({ initial, sha: initialSha, schema, save, successMessage = "Saved" }: DocFormOptions<T, Out>) {
  const toast = useToast();
  const [data, setData] = useState<T>(initial);
  const [saved, setSaved] = useState<T>(initial);
  const [sha, setSha] = useState(initialSha);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  /** bump to remount uncontrolled editors (ParagraphsEditor) after a discard */
  const [resetKey, setResetKey] = useState(0);

  const dirty = useMemo(() => JSON.stringify(data) !== JSON.stringify(saved), [data, saved]);

  const patch = useCallback((p: Partial<T> | ((d: T) => T)) => setData((d) => (typeof p === "function" ? (p as (d: T) => T)(d) : { ...d, ...p })), []);

  const submit = useCallback(async (): Promise<boolean> => {
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      setErrors(errorsFromIssues(parsed.error.issues));
      toast.error("Some fields need attention.");
      return false;
    }
    setSaving(true);
    try {
      const r = await save(parsed.data, sha);
      if (!r.ok) {
        setErrors(r.issues ? errorsFromIssues(r.issues) : {});
        toast.error(r.error);
        return false;
      }
      setErrors({});
      setSha(r.sha);
      // keep the client-side list keys: the saved copy is what the user sees, minus nothing
      setSaved(data);
      toast.success(successMessage);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
      return false;
    } finally {
      setSaving(false);
    }
  }, [data, save, schema, sha, successMessage, toast]);

  const discard = useCallback(() => {
    setData(saved);
    setErrors({});
    setResetKey((k) => k + 1);
  }, [saved]);

  return { data, setData, patch, saved, sha, errors, setErrors, dirty, saving, submit, discard, resetKey };
}

/** Warn before leaving the page (browser unload and in-app link clicks) while there are unsaved changes. */
export function useDirtyGuard(dirty: boolean, message = "You have unsaved changes. Leave this page and lose them?") {
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = message;
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname + url.search === location.pathname + location.search) return;
      if (!window.confirm(message)) {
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
  }, [dirty, message]);
}

/** Cmd/Ctrl+S saves. */
export function useSaveShortcut(onSave: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        onSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSave, enabled]);
}

// ---------------------------------------------------------------------------
// Client-only keys for list rows (content objects have no ids). zod strips `_id` on save.

export type Keyed<T> = T & { _id?: string };
let seq = 0;
export const newKey = () => `k${Date.now().toString(36)}${(seq++).toString(36)}`;
export const keyed = <T extends object>(items: T[]): Keyed<T>[] => items.map((it) => ({ ...it, _id: newKey() }));
export const keyOf = (item: unknown, i: number) => (item as { _id?: string })?._id ?? `i${i}`;
