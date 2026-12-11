"use client";
import clsx from "clsx";
import { ChevronDown, ChevronUp, GripVertical, Pencil, Plus, RotateCcw, Save, Trash2, UserSquare2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { Person } from "@/lib/schemas";
import { reorderPeople, type PeopleGroup } from "@/server/actions/people";
import { useImageUrl } from "../AdminConfig";
import { Button, Card, EmptyState, PageHeader, Tabs, moveItem, useToast } from "../ui";
import { GROUP_HINT, GROUP_LABEL, GROUP_SINGULAR, PEOPLE_GROUPS, peopleHref } from "./groups";
import { usePersonDelete } from "./usePersonDelete";

interface Props {
  group: PeopleGroup;
  people: Person[];
  counts: Record<PeopleGroup, number>;
}

/** Directors or experts as a sortable list. Drag (or use the arrows), then "Save order" writes the group in one commit. */
export default function PeopleList({ group, people: initial, counts }: Props) {
  const router = useRouter();
  const toast = useToast();
  const url = useImageUrl();
  const [people, setPeople] = useState(initial);
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [saving, startSaving] = useTransition();
  const dirty = people.length !== initial.length || people.some((p, i) => p.slug !== initial[i]?.slug);
  const { requestDelete, checking, dialogs } = usePersonDelete(group, (next) => {
    setPeople(next);
    router.refresh();
  });

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const saveOrder = () =>
    startSaving(async () => {
      const r = await reorderPeople({ group, slugs: people.map((p) => p.slug) });
      if (!r.ok) return toast.error(r.error);
      setPeople(r.people);
      toast.success(`Saved the ${group} order`);
      router.refresh();
    });

  const drop = (to: number) => {
    if (dragging !== null) setPeople(moveItem(people, dragging, to));
    setDragging(null);
    setOver(null);
  };

  return (
    <>
      <PageHeader
        title="People"
        description={GROUP_HINT[group]}
        actions={
          <>
            {dirty && (
              <Button icon={<RotateCcw size={14} />} onClick={() => setPeople(initial)} disabled={saving}>
                Reset
              </Button>
            )}
            {dirty && (
              <Button variant="primary" icon={<Save size={14} />} loading={saving} onClick={saveOrder}>
                Save order
              </Button>
            )}
            {!dirty && (
              <Button variant="primary" icon={<Plus size={14} />} href={`/admin/people/${group}/new`}>
                Add {GROUP_SINGULAR[group]}
              </Button>
            )}
          </>
        }
      />
      <Tabs className="mb-4" value={group} tabs={PEOPLE_GROUPS.map((g) => ({ id: g, label: GROUP_LABEL[g], count: g === group ? people.length : counts[g], href: peopleHref(g) }))} />
      {people.length === 0 ? (
        <Card>
          <EmptyState
            icon={<UserSquare2 size={18} />}
            title={`No ${group} yet`}
            description={`Add the first ${GROUP_SINGULAR[group]}: name, role, photo and a short bio.`}
            action={
              <Button variant="primary" icon={<Plus size={14} />} href={`/admin/people/${group}/new`}>
                Add {GROUP_SINGULAR[group]}
              </Button>
            }
          />
        </Card>
      ) : (
        <Card padded={false}>
          <ol className="divide-y divide-line">
            {people.map((p, i) => (
              <li
                key={p.slug}
                onDragOver={(e) => {
                  if (dragging === null) return;
                  e.preventDefault();
                  setOver(i);
                }}
                onDrop={() => drop(i)}
                className={clsx("flex items-center gap-2 px-2 py-2 sm:gap-3 sm:px-3", over === i && dragging !== i && "bg-brand-light/50", dragging === i && "opacity-50")}
              >
                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    draggable={!saving}
                    onDragStart={(e) => {
                      setDragging(i);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => {
                      setDragging(null);
                      setOver(null);
                    }}
                    aria-label={`Drag to reorder ${p.name}`}
                    className="cursor-grab rounded p-1 text-muted hover:bg-black/5 hover:text-ink active:cursor-grabbing"
                  >
                    <GripVertical size={14} />
                  </button>
                  <div className="flex flex-col">
                    <button type="button" aria-label="Move up" disabled={saving || i === 0} onClick={() => setPeople(moveItem(people, i, i - 1))} className="rounded p-0.5 text-muted hover:text-ink disabled:opacity-30">
                      <ChevronUp size={12} />
                    </button>
                    <button type="button" aria-label="Move down" disabled={saving || i === people.length - 1} onClick={() => setPeople(moveItem(people, i, i + 1))} className="rounded p-0.5 text-muted hover:text-ink disabled:opacity-30">
                      <ChevronDown size={12} />
                    </button>
                  </div>
                </div>
                <span className="w-5 shrink-0 text-right font-mono text-[11px] text-muted">{i + 1}</span>
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-md bg-paper">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url(p.image)} alt="" className="h-full w-full object-cover object-top" />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-muted">
                      <UserSquare2 size={16} />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/people/${group}/${p.slug}`} className="block truncate font-medium hover:text-brand">
                    {p.name}
                  </Link>
                  <p className="truncate text-xs text-muted">{p.role || <span className="italic">No role</span>}</p>
                </div>
                <span className="hidden max-w-56 truncate font-mono text-[11px] text-muted lg:block">/team/{p.slug}</span>
                <span className="hidden text-[11px] text-muted md:block">
                  {p.bio.length} ¶
                </span>
                <Button size="sm" icon={<Pencil size={13} />} href={`/admin/people/${group}/${p.slug}`} className="hidden sm:inline-flex">
                  Edit
                </Button>
                <Button size="sm" variant="ghost" aria-label={`Delete ${p.name}`} icon={<Trash2 size={13} />} loading={checking === p.slug} disabled={saving} onClick={() => requestDelete(p)} className="text-muted hover:text-red-600" />
              </li>
            ))}
          </ol>
        </Card>
      )}
      <p className="mt-3 text-xs text-muted">Drag the handle or use the arrows to reorder; the new order is saved to the site only after “Save order”.</p>
      {dialogs}
    </>
  );
}
