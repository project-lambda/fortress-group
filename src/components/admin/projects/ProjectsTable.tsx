"use client";
import clsx from "clsx";
import { ArrowDownUp, ChevronDown, ChevronUp, GripVertical, ImageIcon, Search, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useMemo, useOptimistic, useState, useTransition } from "react";
import { PROJECT_STATUSES, type Project, type ProjectStatus } from "@/lib/schemas";
import { reorderProjects, setProjectFeatured } from "@/server/actions/projects";
import { useImageUrl } from "../AdminConfig";
import { Button, Card, Input, moveItem, StatusBadge, Switch, Table, Tabs, useToast } from "../ui";

export type StatusLabels = Record<ProjectStatus, string>;

const fmtSize = (n: number | null) => (n ? `${n.toLocaleString("en-US")} sft` : "—");
const fmtDate = (d: string) => {
  const t = new Date(`${d}T00:00:00Z`);
  return Number.isNaN(t.getTime()) ? d : t.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};

function Thumb({ src, className }: { src: string | null; className?: string }) {
  const url = useImageUrl();
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url(src)} alt="" loading="lazy" className={clsx("h-9 w-14 max-w-none shrink-0 rounded border border-line object-cover", className)} />
  ) : (
    <span className={clsx("grid h-9 w-14 shrink-0 place-items-center rounded border border-line bg-paper text-muted", className)}>
      <ImageIcon size={14} />
    </span>
  );
}

/** Switch that saves on toggle; the optimistic value reverts when the action fails. */
function FeaturedSwitch({ project }: { project: Project }) {
  const [featured, setFeatured] = useOptimistic(project.featured);
  const toast = useToast();
  return (
    <span onClick={(e) => e.stopPropagation()} className="inline-flex">
      <Switch
        checked={featured}
        onChange={(v) =>
          startTransition(async () => {
            setFeatured(v);
            const r = await setProjectFeatured(project.slug, v);
            if (!r.ok) toast.error(r.error);
          })
        }
      />
    </span>
  );
}

/** Full-list drag order; saved as one commit through reorderProjects. */
function ReorderList({ projects, statusLabels, onDone }: { projects: Project[]; statusLabels: StatusLabels; onDone: () => void }) {
  const [items, setItems] = useState(projects);
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const changed = items.some((p, i) => p.slug !== projects[i]?.slug);

  const drop = (to: number) => {
    if (dragging !== null) setItems(moveItem(items, dragging, to));
    setDragging(null);
    setOver(null);
  };
  const save = () =>
    start(async () => {
      const r = await reorderProjects(items.map((p) => p.slug));
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      toast.success(r.changed ? `Order saved: ${r.changed} project${r.changed === 1 ? "" : "s"} moved, one commit` : "Order unchanged");
      onDone();
    });

  return (
    <Card
      title="Reorder projects"
      description="Drag the handle or use the arrows. The first project appears first on the site. Saving writes every moved project in one commit."
      padded={false}
      actions={
        <>
          <Button size="sm" onClick={onDone} disabled={pending}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" onClick={save} loading={pending} disabled={!changed}>
            Save order
          </Button>
        </>
      }
    >
      <ol className="divide-y divide-line">
        {items.map((p, i) => (
          <li
            key={p.slug}
            onDragOver={(e) => {
              if (dragging === null) return;
              e.preventDefault();
              setOver(i);
            }}
            onDrop={() => drop(i)}
            className={clsx("flex items-center gap-3 px-3 py-1.5 text-[13px]", over === i && dragging !== i && "bg-brand-light/50", dragging === i && "opacity-50")}
          >
            <span className="w-6 text-right font-mono text-[11px] text-muted">{i + 1}</span>
            <button
              type="button"
              draggable={!pending}
              onDragStart={(e) => {
                setDragging(i);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragEnd={() => {
                setDragging(null);
                setOver(null);
              }}
              aria-label={`Drag ${p.name}`}
              className="cursor-grab rounded p-1 text-muted hover:bg-black/5 hover:text-ink active:cursor-grabbing"
            >
              <GripVertical size={14} />
            </button>
            <Thumb src={p.image} className="h-7 w-11" />
            <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
            <span className="hidden truncate text-muted sm:block sm:w-40">{p.area ?? "—"}</span>
            <StatusBadge status={p.status} label={statusLabels[p.status]} className="hidden md:inline-flex" />
            <span className="flex shrink-0 items-center">
              <button type="button" aria-label="Move up" disabled={pending || i === 0} onClick={() => setItems(moveItem(items, i, i - 1))} className="rounded p-1 text-muted hover:text-ink disabled:opacity-30">
                <ChevronUp size={14} />
              </button>
              <button type="button" aria-label="Move down" disabled={pending || i === items.length - 1} onClick={() => setItems(moveItem(items, i, i + 1))} className="rounded p-1 text-muted hover:text-ink disabled:opacity-30">
                <ChevronDown size={14} />
              </button>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export default function ProjectsTable({ projects, statusLabels }: { projects: Project[]; statusLabels: StatusLabels }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"all" | ProjectStatus>("all");
  const [reordering, setReordering] = useState(false);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: projects.length };
    for (const s of PROJECT_STATUSES) c[s] = projects.filter((p) => p.status === s).length;
    return c;
  }, [projects]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return projects.filter((p) => (tab === "all" || p.status === tab) && (!needle || [p.name, p.title, p.slug, p.area ?? ""].some((s) => s.toLowerCase().includes(needle))));
  }, [projects, q, tab]);

  if (reordering) return <ReorderList projects={projects} statusLabels={statusLabels} onDone={() => setReordering(false)} />;

  return (
    <Card padded={false}>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        <div className="relative min-w-48 flex-1">
          <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, area or slug" aria-label="Search projects" className="pl-8!" />
        </div>
        <Button size="sm" icon={<ArrowDownUp size={14} />} onClick={() => setReordering(true)} disabled={projects.length < 2}>
          Reorder
        </Button>
      </div>
      <Tabs
        className="px-2"
        value={tab}
        onChange={(id) => setTab(id as typeof tab)}
        tabs={[{ id: "all", label: "All", count: counts.all }, ...PROJECT_STATUSES.map((s) => ({ id: s, label: statusLabels[s], count: counts[s] }))]}
      />
      <Table<Project>
        rows={rows}
        rowKey={(p) => p.slug}
        onRowClick={(p) => router.push(`/admin/projects/${p.slug}`)}
        empty={q ? `No project matches “${q}”` : "No projects in this status"}
        columns={[
          { key: "image", header: "", width: "4.5rem", cell: (p) => <Thumb src={p.image} /> },
          {
            key: "name",
            header: "Project",
            cell: (p) => (
              <div className="min-w-0">
                <Link href={`/admin/projects/${p.slug}`} onClick={(e) => e.stopPropagation()} className="block truncate font-medium hover:text-brand">
                  {p.name}
                  {p.featured && <Star size={11} className="ml-1 inline -mt-0.5 fill-amber-400 text-amber-400" aria-label="Featured" />}
                </Link>
                <span className="block truncate font-mono text-[11px] text-muted">{p.slug}</span>
              </div>
            ),
          },
          { key: "area", header: "Area", hideOnMobile: true, cell: (p) => p.area ?? <span className="text-muted">—</span> },
          { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status} label={statusLabels[p.status]} /> },
          { key: "size", header: "Size", align: "right", hideOnMobile: true, cell: (p) => fmtSize(p.size) },
          { key: "date", header: "Date", className: "hidden lg:table-cell", cell: (p) => <span className="whitespace-nowrap text-muted">{fmtDate(p.date)}</span> },
          { key: "featured", header: "Featured", align: "center", width: "5.5rem", cell: (p) => <FeaturedSwitch project={p} /> },
        ]}
      />
      <p className="border-t border-line px-3 py-2 text-[11px] text-muted">
        {rows.length} of {projects.length} projects. The featured switch saves at once; every other change opens the editor.
      </p>
    </Card>
  );
}
