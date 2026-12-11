"use client";
import { ExternalLink, Pencil } from "lucide-react";
import { useAdminConfig } from "../AdminConfig";
import { Button, Card, PageHeader } from "../ui";
import { EXTRA_PAGES, ORDERED_PAGES, PAGE_META } from "./registry";

/** /admin/pages: one card per editable page, with Edit and "View on site" (preview of the content branch). */
export default function PagesIndex() {
  const { previewUrl } = useAdminConfig();
  const cards = [...ORDERED_PAGES.map((slug) => ({ slug, href: `/admin/pages/${slug}`, ...PAGE_META[slug] })), ...EXTRA_PAGES];
  return (
    <>
      <PageHeader title="Pages" description="About, story, mission, chairman, advisors, departments, CSR, contact, the concern pages and the logo strip." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c) => (
          <Card key={c.slug} className="flex flex-col">
            <div className="flex h-full flex-col gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold">{c.title}</h2>
                <p className="mt-0.5 text-xs text-muted">{c.description}</p>
                <p className="mt-2 font-mono text-[11px] text-muted">{c.path}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button href={c.href} variant="primary" size="sm" icon={<Pencil size={13} />}>
                  Edit
                </Button>
                <Button href={`${previewUrl}${c.path}`} target="_blank" size="sm" icon={<ExternalLink size={13} />}>
                  View on site
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
