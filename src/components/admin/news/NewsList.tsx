"use client";
import { ImageIcon, Newspaper, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { NewsItem } from "@/lib/schemas";
import { useImageUrl } from "../AdminConfig";
import { Button, Card, EmptyState, PageHeader, StatusBadge, Table, Tabs } from "../ui";
import { formatIsoDate, newsHref } from "./format";

type Filter = "all" | "published" | "draft";

export default function NewsList({ items }: { items: NewsItem[] }) {
  const router = useRouter();
  const url = useImageUrl();
  const [filter, setFilter] = useState<Filter>("all");
  const published = items.filter((n) => n.published);
  const drafts = items.filter((n) => !n.published);
  const shown = filter === "published" ? published : filter === "draft" ? drafts : items;

  return (
    <>
      <PageHeader
        title="News"
        description="News & events on /news, newest first. Only published items reach the site."
        actions={
          <Button variant="primary" icon={<Plus size={14} />} href="/admin/news/new">
            New item
          </Button>
        }
      />
      {items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Newspaper size={18} />}
            title="No news yet"
            description="Write the first item: a title, a date, a picture and a few paragraphs."
            action={
              <Button variant="primary" icon={<Plus size={14} />} href="/admin/news/new">
                New item
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <Tabs
            className="mb-4"
            value={filter}
            onChange={(id) => setFilter(id as Filter)}
            tabs={[
              { id: "all", label: "All", count: items.length },
              { id: "published", label: "Published", count: published.length },
              { id: "draft", label: "Drafts", count: drafts.length },
            ]}
          />
          <Card padded={false}>
            <Table<NewsItem>
              rows={shown}
              rowKey={(n) => n.slug}
              onRowClick={(n) => router.push(newsHref(n.slug))}
              empty={filter === "draft" ? "No drafts" : "Nothing published yet"}
              columns={[
                {
                  key: "image",
                  header: "",
                  width: "64px",
                  cell: (n) => (
                    <span className="block h-10 w-14 overflow-hidden rounded bg-paper">
                      {n.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={url(n.image)} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="grid h-full w-full place-items-center text-muted">
                          <ImageIcon size={14} />
                        </span>
                      )}
                    </span>
                  ),
                },
                {
                  key: "title",
                  header: "Title",
                  cell: (n) => (
                    <span className="block min-w-0">
                      <span className="block truncate font-medium">{n.title}</span>
                      <span className="block truncate font-mono text-[11px] text-muted">/news/{n.slug}</span>
                    </span>
                  ),
                },
                { key: "date", header: "Date", width: "120px", hideOnMobile: true, cell: (n) => <span className="whitespace-nowrap text-muted">{formatIsoDate(n.date)}</span> },
                { key: "body", header: "Body", width: "70px", hideOnMobile: true, align: "right", cell: (n) => <span className="text-muted">{n.body.length} ¶</span> },
                { key: "status", header: "Status", width: "110px", cell: (n) => <StatusBadge status={n.published ? "published" : "draft"} /> },
              ]}
            />
          </Card>
        </>
      )}
    </>
  );
}
