import { z } from "zod";
import { nullableImageSchema, paragraphsSchema, slugSchema } from "./common.ts";

/** One entry of content/directors.json or content/experts.json */
export const personSchema = z.object({
  slug: slugSchema,
  name: z.string().min(1),
  role: z.string(),
  image: nullableImageSchema,
  bio: paragraphsSchema,
  order: z.number().int(),
});
export type Person = z.infer<typeof personSchema>;
export const peopleSchema = z.array(personSchema);
