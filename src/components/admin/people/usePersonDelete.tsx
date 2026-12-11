"use client";
import { useState, type ReactNode } from "react";
import type { Person } from "@/lib/schemas";
import { deletePerson, getPersonReferences, type PeopleGroup } from "@/server/actions/people";
import { Button, Confirm, Dialog, useToast } from "../ui";
import { GROUP_SINGULAR } from "./groups";

/**
 * Delete flow shared by the list and the editor: look up who links to /team/<slug> first; show the links and refuse
 * when there are any, otherwise confirm and delete. `onDeleted` receives the group's remaining people.
 */
export function usePersonDelete(group: PeopleGroup, onDeleted: (people: Person[]) => void) {
  const toast = useToast();
  const [checking, setChecking] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<{ person: Person; references: string[] } | null>(null);
  const [confirming, setConfirming] = useState<Person | null>(null);

  const requestDelete = async (person: Person) => {
    setChecking(person.slug);
    try {
      const r = await getPersonReferences({ slug: person.slug });
      if (!r.ok) return toast.error(r.error);
      if (r.references.length) setBlocked({ person, references: r.references });
      else setConfirming(person);
    } finally {
      setChecking(null);
    }
  };

  const dialogs: ReactNode = (
    <>
      <Confirm
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        danger
        title={`Delete ${GROUP_SINGULAR[group]}?`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!confirming) return;
          const r = await deletePerson({ group, slug: confirming.slug });
          if (!r.ok) {
            toast.error(r.error);
            if (r.references?.length) setBlocked({ person: confirming, references: r.references });
            return;
          }
          toast.success(`Removed ${confirming.name}`);
          onDeleted(r.people);
        }}
      >
        <p>
          <strong>{confirming?.name}</strong> is removed from the {group} list and <span className="font-mono text-xs">/team/{confirming?.slug}</span> disappears from the site. The photo stays in the media library.
        </p>
      </Confirm>
      <Dialog
        open={blocked !== null}
        onClose={() => setBlocked(null)}
        title={`${blocked?.person.name ?? "This person"} is still linked`}
        description="Remove or change these links first, then delete again."
        size="sm"
        footer={<Button onClick={() => setBlocked(null)}>Close</Button>}
      >
        <ul className="grid gap-1 text-[13px]">
          {blocked?.references.map((r) => (
            <li key={r} className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              <span className="font-mono text-xs">content/{r}.json</span>
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  );

  return { requestDelete, checking, dialogs };
}
