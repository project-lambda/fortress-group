"use client";
import type { ReactNode } from "react";
import type { Crumb } from "../../ui";
import { Card, Field, ParagraphsEditor } from "../../ui";
import { HeaderFields, type HeaderLike } from "../fields";
import { errorAt, type FieldErrors } from "../useDocForm";
import { PAGE_META, type PageSlug } from "../registry";

export const crumbsFor = (page: PageSlug): Crumb[] => [{ label: "Pages", href: "/admin/pages" }, { label: PAGE_META[page].title }];

/** Field + ParagraphsEditor; remounts on `resetKey` because the editor's textarea is uncontrolled. */
export function ParagraphsField({ label, value, onChange, path, errors, resetKey, rows, hint }: { label: ReactNode; value: string[]; onChange: (v: string[]) => void; path?: string; errors?: FieldErrors; resetKey: number | string; rows?: number; hint?: ReactNode }) {
  const error = path && errors ? errorAt(errors, path) : null;
  return (
    <Field label={label} hint={hint ?? "Separate paragraphs with a blank line"} error={error}>
      <ParagraphsEditor key={resetKey} value={value} onChange={onChange} rows={rows} />
    </Field>
  );
}

/** The "Header" card every editorial page starts with; `children` holds the intro field where the page has one. */
export function HeaderCard<T extends HeaderLike>({ data, onChange, errors, children }: { data: T; onChange: (next: T) => void; errors: FieldErrors; children?: ReactNode }) {
  return (
    <Card title="Header" description="Eyebrow, title with gold accent and the background image at the top of the page">
      <div className="grid gap-4">
        <HeaderFields data={data} onChange={onChange} errors={errors} />
        {children}
      </div>
    </Card>
  );
}
