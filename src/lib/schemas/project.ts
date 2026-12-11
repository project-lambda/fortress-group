import { z } from "zod";
import { isoDateSchema, nullableImageSchema, imageSchema, paragraphsSchema, slugSchema } from "./common.ts";

export const PROJECT_STATUSES = ["sale-ongoing", "ongoing", "completed", "upcoming"] as const;
export const projectStatusSchema = z.enum(PROJECT_STATUSES);
export type ProjectStatus = z.infer<typeof projectStatusSchema>;

/** content/projects/<slug>.json */
export const projectSchema = z.object({
  id: z.number().int(),
  slug: slugSchema,
  title: z.string().min(1),
  name: z.string().min(1),
  size: z.number().nullable(),
  area: z.string().nullable(),
  status: projectStatusSchema,
  image: nullableImageSchema,
  gallery: z.array(imageSchema),
  description: paragraphsSchema,
  date: isoDateSchema,
  featured: z.boolean(),
  lat: z.number(),
  lng: z.number(),
  geo: z.enum(["exact", "approx"]),
  order: z.number().int(),
});
export type Project = z.infer<typeof projectSchema>;
