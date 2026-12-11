"use client";
import { ArrowLeft, ExternalLink, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { NewsItem } from "@/lib/schemas";
import { deleteNews, saveNews } from "@/server/actions/news";
import { useAdminConfig } from "../AdminConfig";
import { Button, Card, Confirm, Field, ImagePicker, Input, PageHeader, ParagraphsEditor, SlugInput, StatusBadge, Switch, Textarea, isValidSlug, useToast } from "../ui";
import { newsHref } from "./format";

interface Props {
  /** null creates a new item */
  item: NewsItem | null;
  /** YYYY-MM-DD preset for a new item */
  defaultDate: string;
}

export default function NewsForm({ item, defaultDate }: Props) {
  const router = useRouter();
  const toast = useToast();
  const { previewUrl } = useAdminConfig();
  const [title, setTitle] = useState(item?.title ?? "");
  const [slug, setSlug] = useState(item?.slug ?? "");
  const [locked, setLocked] = useState(item !== null);
  const [date, setDate] = useState(item?.date ?? defaultDate);
  const [image, setImage] = useState<string | null>(item?.image ?? null);
  const [excerpt, setExcerpt] = useState(item?.excerpt ?? "");
  const [body, setBody] = useState<string[]>(item?.body ?? []);
  const [published, setPublished] = useState(item?.published ?? false);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, startSaving] = useTransition();
  const [done, setDone] = useState(false);

  const draft: NewsItem = { slug, title: title.trim(), image, date, excerpt: excerpt.trim(), body, published };
  const dirty = !done && JSON.stringify(draft) !== JSON.stringify(item ?? { slug: "", title: "", image: null, date: defaultDate, excerpt: "", body: [], published: false });

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = () => {
    if (!draft.title) return toast.error("Enter a title");
    if (!isValidSlug(slug)) return setSlugError("Enter a valid slug");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return toast.error("Pick a date");
    setSlugError(null);
    startSaving(async () => {
      const r = await saveNews({ originalSlug: item?.slug ?? null, item: draft });
      if (!r.ok) {
        toast.error(r.error);
        if (/slug/i.test(r.error)) setSlugError(r.error);
        return;
      }
      toast.success(`${item ? "Saved" : "Created"} “${r.item.title}”${r.item.published ? "" : " (draft)"}`);
      if (!item || r.slug !== item.slug) {
        setDone(true);
        router.replace(newsHref(r.slug));
      }
      router.refresh();
    });
  };

  const remove = async () => {
    if (!item) return;
    const r = await deleteNews({ slug: item.slug });
    if (!r.ok) return toast.error(r.error);
    setDone(true);
    toast.success(`Deleted “${item.title}”`);
    router.push("/admin/news");
    router.refresh();
  };

  const heading = item ? item.title : "New news item";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2">
            {heading}
            {item && <StatusBadge status={item.published ? "published" : "draft"} />}
          </span>
        }
        description={item ? `content/news/${item.slug}.json` : "Saved as content/news/<slug>.json; publish it when it is ready."}
        breadcrumbs={[{ label: "News", href: "/admin/news" }, { label: heading }]}
        actions={
          <>
            {item && (
              <Button variant="ghost" icon={<Trash2 size={14} />} disabled={saving} onClick={() => setConfirmDelete(true)} className="text-red-600 hover:bg-red-50">
                Delete
              </Button>
            )}
            <Button icon={<ArrowLeft size={14} />} href="/admin/news">
              Back
            </Button>
            <Button type="submit" variant="primary" icon={<Save size={14} />} loading={saving} disabled={item !== null && !dirty}>
              {item ? "Save" : "Create"}
            </Button>
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-5">
          <Card title="Story">
            <div className="grid gap-4">
              <Field label="Title" htmlFor="n-title" required>
                <Input id="n-title" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus={!item} />
              </Field>
              <Field label="Slug" hint={item ? "Unlock to rename; the file is moved and the old address stops working." : "Derived from the title; the address of the story."} error={slugError}>
                <SlugInput value={slug} onChange={setSlug} from={item ? undefined : title} locked={locked} onLockedChange={item ? setLocked : undefined} prefix="/news/" />
              </Field>
              <Field label="Excerpt" htmlFor="n-excerpt" hint="One or two sentences shown on the /news cards and under the title of the story.">
                <Textarea id="n-excerpt" rows={3} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
              </Field>
              <Field label="Body" hint="Paragraphs separated by a blank line.">
                <ParagraphsEditor value={body} onChange={setBody} rows={14} />
              </Field>
            </div>
          </Card>
        </div>
        <div className="grid gap-5 self-start">
          <Card title="Publishing">
            <div className="grid gap-4">
              <Switch checked={published} onChange={setPublished} label="Published" description={published ? "Appears on /news and gets its own page at the next publish." : "Kept as a draft; never reaches the site."} />
              <Field label="Date" htmlFor="n-date" required hint="Shown on the card; newest first.">
                <Input id="n-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </Field>
              {item && (
                <div className="grid gap-1">
                  <Button href={`${previewUrl}/news/${item.slug}`} target="_blank" icon={<ExternalLink size={14} />} disabled={!item.published}>
                    View on site
                  </Button>
                  <p className="text-[11px] text-muted">{item.published ? "Opens the preview deployment; it shows the item once Vercel has rebuilt." : "Available once the item is published and saved."}</p>
                </div>
              )}
            </div>
          </Card>
          <Card title="Image" description="Shown 4:3 on the cards and as the story's hero">
            <ImagePicker value={image} onChange={setImage} aspect="video" />
          </Card>
        </div>
      </div>
      <Confirm open={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={remove} danger title="Delete news item?" confirmLabel="Delete">
        <p>
          <strong>{item?.title}</strong> is removed from the site and <span className="font-mono text-xs">content/news/{item?.slug}.json</span> is deleted in one commit. The image stays in the media library.
        </p>
      </Confirm>
    </form>
  );
}
