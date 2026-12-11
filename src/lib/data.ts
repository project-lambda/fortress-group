// Typed accessors over the generated src/data/site.json (built from content/** by scripts/build-content.mjs).
// Only types are imported from the schemas, so zod never reaches the public bundle.
import site from "@/data/site.json";
import type { Area, Award, Company, Concern, ConcernPage, NewsItem, Pages, Person, Project, ProjectStatus, Settings, Value } from "@/lib/schemas";

export type { Area, Award, Company, Concern, ConcernPage, NewsItem, Pages, Person, Project, ProjectStatus, Settings, Value };

export const company = site.company as Company;
export const settings = site.settings as Settings;
export const pages = site.pages as Pages;
export const projects = site.projects as Project[];
export const areas = site.areas as Area[];
export const directors = site.directors as Person[];
export const experts = site.experts as Person[];
export const awards = site.awards as Award[];
export const concerns = site.concerns as Concern[];
export const news = site.news as NewsItem[];
export const values = site.values as Value[];
export const concernPages = site.concernPages as ConcernPage[];
export const getConcern = (slug: string) => concernPages.find((c) => c.slug === slug);

export const ABOUT_LINKS = [
  { href: "/about", label: "About Us" },
  { href: "/about/story", label: "Our Story" },
  { href: "/about/mission", label: "Mission, Vision & Values" },
  { href: "/about/chairman", label: "Chairman's Message" },
  { href: "/about/advisors", label: "Board of Advisors" },
  { href: "/team", label: "Directors & Management" },
  { href: "/about/departments", label: "Departments" },
  { href: "/about/awards", label: "Awards & Recognition" },
  { href: "/about/csr", label: "CSR" },
];
export const CONCERN_LINKS = concernPages.map((c) => ({ href: `/concerns/${c.slug}`, label: c.title }));

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  "sale-ongoing": "Sale Ongoing",
  ongoing: "Ongoing",
  completed: "Completed",
  upcoming: "Upcoming",
};

export const featuredProjects = projects.filter((p) => p.featured && p.image);
export const completedProjects = projects.filter((p) => p.status === "completed");
export const ongoingProjects = projects.filter((p) => p.status === "ongoing" || p.status === "sale-ongoing");

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}
export function getPerson(slug: string) {
  return [...directors, ...experts].find((p) => p.slug === slug);
}
/** A published news item; site.json never carries unpublished ones. */
export function getNews(slug: string) {
  return news.find((n) => n.slug === slug);
}
export function shortName(p: Project) {
  return p.name.replace(/^Fortress\s+/i, "");
}
export function relatedProjects(p: Project, n = 4) {
  return projects.filter((x) => x.slug !== p.slug && x.image && (x.area === p.area || x.status === p.status)).slice(0, n);
}

export const stats = settings.stats;
