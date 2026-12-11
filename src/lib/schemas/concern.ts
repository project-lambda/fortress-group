import { z } from "zod";
import { imageSchema, nullableImageSchema, paragraphsSchema, slugSchema } from "./common.ts";

/** One entry of content/concerns.json (the logo strip under Awards) */
export const concernSchema = z.object({ slug: slugSchema, title: z.string().min(1), image: nullableImageSchema });
export type Concern = z.infer<typeof concernSchema>;
export const concernsSchema = z.array(concernSchema);

/** content/concern-pages/<slug>.json (/concerns/<slug>) */
export const concernPageSchema = z.object({
  slug: slugSchema,
  title: z.string().min(1),
  short: z.string(),
  sector: z.string(),
  image: nullableImageSchema,
  hero: imageSchema,
  tagline: z.string(),
  status: z.enum(["active", "coming-soon"]),
  summary: paragraphsSchema,
  order: z.number().int(),
});
export type ConcernPage = z.infer<typeof concernPageSchema>;
