// Which admin editor owns which public page: titles, descriptions and the public path for "View on site".
import { PAGE_SLUGS, type ConcernPage, type Pages } from "@/lib/schemas";

export type PageSlug = keyof Pages;

export interface PageMeta {
  title: string;
  description: string;
  /** public path, appended to the preview URL */
  path: string;
}

export const PAGE_META: Record<PageSlug, PageMeta> = {
  about: { title: "About Us", description: "Header, the “Our story” section and the home-page teaser", path: "/about" },
  story: { title: "Our Story", description: "Header, intro and the chapters", path: "/about/story" },
  mission: { title: "Mission, Vision & Values", description: "Header, intro, vision image and the seven values", path: "/about/mission" },
  chairman: { title: "Chairman's Message", description: "Portrait, quote, message and signature", path: "/about/chairman" },
  advisors: { title: "Board of Advisors", description: "Header, intro and the advisors listed after the directors", path: "/about/advisors" },
  departments: { title: "Departments", description: "Header, intro and the six departments", path: "/about/departments" },
  csr: { title: "CSR", description: "Header, intro, photo and the initiatives", path: "/about/csr" },
  contact: { title: "Contact", description: "Header, intro, office hours and office note", path: "/contact" },
};

/** Editors under /admin/pages that are not a content/pages/*.json document. */
export const EXTRA_PAGES: (PageMeta & { slug: string; href: string })[] = [
  { slug: "concerns", title: "Concerns logo strip", description: "The sister-concern logos under Awards on the home page", path: "/#awards", href: "/admin/pages/concerns" },
  { slug: "concern-pages", title: "Concern pages", description: "One page per sister concern under /concerns", path: "/concerns", href: "/admin/pages/concern-pages" },
];

export const isPageSlug = (s: string): s is PageSlug => (PAGE_SLUGS as string[]).includes(s);
/** Card order on /admin/pages: the schema order already runs About … Contact. */
export const ORDERED_PAGES: PageSlug[] = PAGE_SLUGS;

/** Starting document for /admin/pages/concern-pages/new (plain module: the server loader builds it). */
export const blankConcernPage = (order: number): ConcernPage => ({ slug: "", title: "", short: "", sector: "", image: null, hero: "", tagline: "", status: "coming-soon", summary: [], order });
