"use client";
import { useMemo } from "react";
import type { Project } from "@/lib/schemas";
import { parseProject, type ParsedProject } from "@/lib/specs";

/** What the public project page will extract from the description: facts, amenity groups, structure, map link. */
export default function ParsedSpecs({ project }: { project: Project }) {
  const parsed = useMemo<ParsedProject | { error: string }>(() => {
    try {
      return parseProject(project);
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Could not parse the description" };
    }
  }, [project]);

  if ("error" in parsed) return <p className="text-xs text-red-700">{parsed.error}</p>;
  const empty = parsed.facts.length === 0 && parsed.groups.length === 0 && parsed.intro.length === 0 && !parsed.note && !parsed.mapUrl;
  if (empty) return <p className="text-xs text-muted">Nothing recognised yet. Lines such as “Flat Area- 2850 SFT”, “Apartment Type- G+M+8”, “Bedrooms-04” or “Land Size- 05 Katha” become facts; amenity names become chips.</p>;

  return (
    <div className="grid gap-4 text-[13px]">
      {parsed.facts.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {parsed.facts.map((f) => (
            <div key={f.key} className="contents">
              <dt className="text-xs text-muted">{f.label}</dt>
              <dd className="font-medium">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {parsed.structure && (
        <p className="text-xs text-muted">
          Structure code <span className="font-mono text-ink">{parsed.structure.code}</span> from “{parsed.structure.raw}”
        </p>
      )}
      {parsed.groups.map((g) => (
        <div key={g.key}>
          <p className="text-xs font-medium">{g.title}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {g.items.map((it) => (
              <span key={it} className="rounded-full bg-brand-light px-2 py-0.5 text-[11px] text-brand-dark">
                {it}
              </span>
            ))}
          </div>
        </div>
      ))}
      {parsed.intro.length > 0 && (
        <p className="text-xs text-muted">
          {parsed.intro.length} intro paragraph{parsed.intro.length === 1 ? "" : "s"} (lines longer than 40 characters that are not facts or amenities).
        </p>
      )}
      {parsed.note && (
        <p className="text-xs">
          <span className="text-muted">Note: </span>
          {parsed.note}
        </p>
      )}
      {parsed.mapUrl && (
        <p className="truncate text-xs">
          <span className="text-muted">Map link: </span>
          <a href={parsed.mapUrl} target="_blank" rel="noreferrer" className="text-brand underline">
            {parsed.mapUrl}
          </a>
        </p>
      )}
    </div>
  );
}
