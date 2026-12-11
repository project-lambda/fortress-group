import { z } from "zod";
import { nullableImageSchema, slugSchema } from "./common.ts";

/** One entry of content/awards.json */
export const awardSchema = z.object({
  slug: slugSchema,
  title: z.string().min(1),
  image: nullableImageSchema,
  description: z.string(),
  year: z.number().int().optional(),
});
export type Award = z.infer<typeof awardSchema>;
export const awardsSchema = z.array(awardSchema);
