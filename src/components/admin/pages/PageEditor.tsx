"use client";
import type { Pages, Value } from "@/lib/schemas";
import AboutEditor from "./editors/AboutEditor";
import AdvisorsEditor from "./editors/AdvisorsEditor";
import ChairmanEditor from "./editors/ChairmanEditor";
import ContactEditor from "./editors/ContactEditor";
import CsrEditor from "./editors/CsrEditor";
import DepartmentsEditor from "./editors/DepartmentsEditor";
import MissionEditor from "./editors/MissionEditor";
import StoryEditor from "./editors/StoryEditor";
import type { PageSlug } from "./registry";

export type PageEditorProps = { page: PageSlug; initial: Pages[PageSlug]; sha: string; values?: { data: Value[]; sha: string } };

/** Picks the editor for one of the eight content/pages/*.json documents. */
export default function PageEditor({ page, initial, sha, values }: PageEditorProps) {
  switch (page) {
    case "about":
      return <AboutEditor initial={initial as Pages["about"]} sha={sha} />;
    case "story":
      return <StoryEditor initial={initial as Pages["story"]} sha={sha} />;
    case "mission":
      return <MissionEditor initial={initial as Pages["mission"]} sha={sha} values={values?.data ?? []} valuesSha={values?.sha ?? ""} />;
    case "chairman":
      return <ChairmanEditor initial={initial as Pages["chairman"]} sha={sha} />;
    case "advisors":
      return <AdvisorsEditor initial={initial as Pages["advisors"]} sha={sha} />;
    case "departments":
      return <DepartmentsEditor initial={initial as Pages["departments"]} sha={sha} />;
    case "csr":
      return <CsrEditor initial={initial as Pages["csr"]} sha={sha} />;
    case "contact":
      return <ContactEditor initial={initial as Pages["contact"]} sha={sha} />;
  }
}
