"use client";
import { ArrowLeft, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { Person } from "@/lib/schemas";
import { savePerson, type PeopleGroup } from "@/server/actions/people";
import { Button, Card, Field, ImagePicker, Input, PageHeader, ParagraphsEditor, SlugInput, isValidSlug, useToast } from "../ui";
import { GROUP_LABEL, GROUP_SINGULAR, peopleHref } from "./groups";
import { usePersonDelete } from "./usePersonDelete";

interface Props {
  group: PeopleGroup;
  /** null creates a new person */
  person: Person | null;
}

export default function PersonForm({ group, person }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(person?.name ?? "");
  const [role, setRole] = useState(person?.role ?? "");
  const [slug, setSlug] = useState(person?.slug ?? "");
  const [locked, setLocked] = useState(person !== null);
  const [image, setImage] = useState<string | null>(person?.image ?? null);
  const [bio, setBio] = useState<string[]>(person?.bio ?? []);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [references, setReferences] = useState<string[]>([]);
  const [saving, startSaving] = useTransition();
  const [done, setDone] = useState(false);
  const { requestDelete, checking, dialogs } = usePersonDelete(group, () => {
    setDone(true);
    router.push(peopleHref(group));
    router.refresh();
  });

  const dirty =
    !done &&
    (name !== (person?.name ?? "") || role !== (person?.role ?? "") || slug !== (person?.slug ?? "") || image !== (person?.image ?? null) || JSON.stringify(bio) !== JSON.stringify(person?.bio ?? []));

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = () => {
    if (!name.trim()) return toast.error("Enter a name");
    if (!isValidSlug(slug)) return setSlugError("Enter a valid slug");
    setSlugError(null);
    setReferences([]);
    startSaving(async () => {
      const r = await savePerson({ group, originalSlug: person?.slug ?? null, person: { slug, name: name.trim(), role: role.trim(), image, bio } });
      if (!r.ok) {
        toast.error(r.error);
        if (r.references?.length) {
          setSlugError(r.error);
          setReferences(r.references);
        }
        return;
      }
      setDone(true);
      toast.success(`${person ? "Saved" : "Added"} ${name.trim()}`);
      router.push(peopleHref(group));
      router.refresh();
    });
  };

  const title = person ? person.name : `New ${GROUP_SINGULAR[group]}`;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <PageHeader
        title={title}
        description={person ? `Editing one of the ${group}; changes are saved as one commit.` : `Added to the end of the ${group} list.`}
        breadcrumbs={[{ label: "People", href: "/admin/people" }, { label: GROUP_LABEL[group], href: peopleHref(group) }, { label: title }]}
        actions={
          <>
            {person && (
              <Button variant="ghost" icon={<Trash2 size={14} />} loading={checking === person.slug} disabled={saving} onClick={() => requestDelete(person)} className="text-red-600 hover:bg-red-50">
                Delete
              </Button>
            )}
            <Button icon={<ArrowLeft size={14} />} href={peopleHref(group)}>
              Back
            </Button>
            <Button type="submit" variant="primary" icon={<Save size={14} />} loading={saving} disabled={!dirty && person !== null}>
              {person ? "Save" : "Add"}
            </Button>
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Card title="Details">
          <div className="grid gap-4">
            <Field label="Name" htmlFor="p-name" required>
              <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} autoFocus={!person} placeholder="Full name as shown on the site" />
            </Field>
            <Field label="Role" htmlFor="p-role" hint="Shown under the name, e.g. “Director, Fortress Real Estate Ltd.”">
              <Input id="p-role" value={role} onChange={(e) => setRole(e.target.value)} />
            </Field>
            <Field label="Slug" hint={person ? "Unlock to rename; refused while another page links to /team/<slug>." : "Derived from the name; the address of the profile page."} error={slugError}>
              <SlugInput value={slug} onChange={setSlug} from={person ? undefined : name} locked={locked} onLockedChange={person ? setLocked : undefined} prefix="/team/" />
              {references.length > 0 && (
                <ul className="mt-1 grid gap-0.5 text-xs text-muted">
                  {references.map((r) => (
                    <li key={r} className="font-mono">
                      content/{r}.json
                    </li>
                  ))}
                </ul>
              )}
            </Field>
            <Field label="Bio" hint="Paragraphs separated by a blank line. Experts without a bio get a short standard line on their page.">
              <ParagraphsEditor value={bio} onChange={setBio} rows={12} />
            </Field>
          </div>
        </Card>
        <Card title="Photo" description="Portrait, cropped to 3:4 on the site">
          <ImagePicker value={image} onChange={setImage} aspect="portrait" label="Choose photo" />
        </Card>
      </div>
      {dialogs}
    </form>
  );
}
