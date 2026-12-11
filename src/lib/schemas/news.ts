import { z } from "zod";
import { isoDateSchema, nullableImageSchema, paragraphsSchema, slugSchema } from "./common.ts";

/** content/news/<slug>.json; only published items reach site.json */
export const newsItemSchema = z.object({
  slug: slugSchema,
  title: z.string().min(1),
  image: nullableImageSchema,
  date: isoDateSchema,
  excerpt: z.string(),
  body: paragraphsSchema,
  published: z.boolean(),
});
export type NewsItem = z.infer<typeof newsItemSchema>;
