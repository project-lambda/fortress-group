import { z } from "zod";
import { imageSchema, pageHeaderSchema, paragraphsSchema, slugSchema } from "./common.ts";

const captionedImageSchema = z.object({ src: imageSchema, alt: z.string() });

/** content/pages/about.json: /about header, its "Our story" section and the home-page AboutTeaser */
export const aboutPageSchema = pageHeaderSchema.extend({
  intro: paragraphsSchema,
  story: z.object({
    eyebrow: z.string(),
    title: z.string(),
    accent: z.string(),
    paragraphs: paragraphsSchema,
    /** first image is the wide one, the next two sit side by side */
    images: z.array(captionedImageSchema),
  }),
  teaser: z.object({
    eyebrow: z.string(),
    title: z.string(),
    accent: z.string(),
    badgeValue: z.string(),
    badgeLabel: z.string(),
    /** two images: the large one top-left, the small one bottom-right */
    images: z.array(captionedImageSchema),
  }),
});
export type AboutPage = z.infer<typeof aboutPageSchema>;

/** content/pages/story.json: /about/story */
export const storyChapterSchema = z.object({ title: z.string(), image: imageSchema, body: paragraphsSchema });
export const storyPageSchema = pageHeaderSchema.extend({
  intro: paragraphsSchema,
  chapters: z.array(storyChapterSchema),
});
export type StoryPage = z.infer<typeof storyPageSchema>;

/** content/pages/mission.json: /about/mission (mission and vision text live in company.json) */
export const missionPageSchema = pageHeaderSchema.extend({
  intro: paragraphsSchema,
  visionImage: imageSchema,
  valuesEyebrow: z.string(),
  valuesTitle: z.string(),
  valuesAccent: z.string(),
});
export type MissionPage = z.infer<typeof missionPageSchema>;

/** content/pages/chairman.json: /about/chairman and the chairman block on /about */
export const chairmanPageSchema = pageHeaderSchema.extend({
  portrait: imageSchema,
  /** slug of the matching director, for the "Full profile" link */
  personSlug: slugSchema,
  name: z.string(),
  role: z.string(),
  quote: z.string(),
  message: paragraphsSchema,
  signature: z.string(),
});
export type ChairmanPage = z.infer<typeof chairmanPageSchema>;

/** content/pages/advisors.json: /about/advisors lists the directors, then any extra advisors here */
export const advisorSchema = z.object({ name: z.string(), role: z.string(), bio: z.string() });
export const advisorsPageSchema = pageHeaderSchema.extend({
  intro: paragraphsSchema,
  advisors: z.array(advisorSchema),
});
export type AdvisorsPage = z.infer<typeof advisorsPageSchema>;

/** content/pages/departments.json: /about/departments */
export const DEPARTMENT_ICONS = ["megaphone", "hardhat", "building", "headset", "wallet", "scale"] as const;
export const departmentSchema = z.object({
  icon: z.enum(DEPARTMENT_ICONS),
  name: z.string(),
  summary: z.string(),
  responsibilities: z.array(z.string()),
  /** which people count to show: "sales" = experts, "engineering" = the Chief Engineer director */
  team: z.enum(["sales", "engineering"]).nullable(),
});
export const departmentsPageSchema = pageHeaderSchema.extend({
  intro: paragraphsSchema,
  departments: z.array(departmentSchema),
});
export type DepartmentsPage = z.infer<typeof departmentsPageSchema>;

/** content/pages/csr.json: /about/csr */
export const csrInitiativeSchema = z.object({ title: z.string(), text: z.string(), image: imageSchema.nullable() });
export const csrPageSchema = pageHeaderSchema.extend({
  intro: paragraphsSchema,
  photo: imageSchema,
  commitmentsEyebrow: z.string(),
  initiatives: z.array(csrInitiativeSchema),
});
export type CsrPage = z.infer<typeof csrPageSchema>;

/** content/pages/contact.json: /contact */
export const contactPageSchema = pageHeaderSchema.extend({
  intro: z.string(),
  /** shown as an extra row when not empty */
  hours: z.string(),
  officeNote: z.string(),
});
export type ContactPage = z.infer<typeof contactPageSchema>;

/** `pages` key of the generated site.json: one entry per file in content/pages */
export const pagesSchema = z.object({
  about: aboutPageSchema,
  story: storyPageSchema,
  mission: missionPageSchema,
  chairman: chairmanPageSchema,
  advisors: advisorsPageSchema,
  departments: departmentsPageSchema,
  csr: csrPageSchema,
  contact: contactPageSchema,
});
export type Pages = z.infer<typeof pagesSchema>;
export const PAGE_SLUGS = Object.keys(pagesSchema.shape) as (keyof Pages)[];
