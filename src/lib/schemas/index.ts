// Shared zod schemas: admin forms, server actions and scripts/build-content.mjs all validate with these.
// Relative imports carry the .ts extension so Node (22.18+ / 24+) can load this barrel directly.
import { z } from "zod";
import { siteAreaSchema } from "./area.ts";
import { awardsSchema } from "./award.ts";
import { companySchema, valuesSchema } from "./company.ts";
import { concernPageSchema, concernsSchema } from "./concern.ts";
import { newsItemSchema } from "./news.ts";
import { pagesSchema } from "./pages.ts";
import { peopleSchema } from "./people.ts";
import { projectSchema } from "./project.ts";
import { settingsSchema } from "./settings.ts";

export * from "./common.ts";
export * from "./project.ts";
export * from "./company.ts";
export * from "./settings.ts";
export * from "./people.ts";
export * from "./news.ts";
export * from "./pages.ts";
export * from "./concern.ts";
export * from "./award.ts";
export * from "./area.ts";
export * from "./lead.ts";
export * from "./user.ts";
export { z };

/** Shape of the generated src/data/site.json */
export const siteSchema = z.object({
  company: companySchema,
  settings: settingsSchema,
  values: valuesSchema,
  areas: z.array(siteAreaSchema),
  awards: awardsSchema,
  concerns: concernsSchema,
  directors: peopleSchema,
  experts: peopleSchema,
  projects: z.array(projectSchema),
  news: z.array(newsItemSchema),
  concernPages: z.array(concernPageSchema),
  pages: pagesSchema,
});
export type Site = z.infer<typeof siteSchema>;

/** Collections stored one file per document under content/<name>/<slug>.json */
export const COLLECTIONS = {
  projects: projectSchema,
  news: newsItemSchema,
  "concern-pages": concernPageSchema,
} as const;
export type CollectionName = keyof typeof COLLECTIONS;

/** Single documents stored as content/<name>.json */
export const DOCS = {
  company: companySchema,
  settings: settingsSchema,
  values: valuesSchema,
  areas: z.array(siteAreaSchema.omit({ count: true })),
  awards: awardsSchema,
  concerns: concernsSchema,
  directors: peopleSchema,
  experts: peopleSchema,
  "pages/about": pagesSchema.shape.about,
  "pages/story": pagesSchema.shape.story,
  "pages/mission": pagesSchema.shape.mission,
  "pages/chairman": pagesSchema.shape.chairman,
  "pages/advisors": pagesSchema.shape.advisors,
  "pages/departments": pagesSchema.shape.departments,
  "pages/csr": pagesSchema.shape.csr,
  "pages/contact": pagesSchema.shape.contact,
} as const;
export type DocName = keyof typeof DOCS;
