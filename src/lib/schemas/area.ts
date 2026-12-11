import { z } from "zod";
import { imageSchema, slugSchema } from "./common.ts";

/** One entry of content/areas.json; `name` must equal the projects' `area` field */
export const areaSchema = z.object({ slug: slugSchema, name: z.string().min(1), image: imageSchema });
export type AreaDoc = z.infer<typeof areaSchema>;
export const areasSchema = z.array(areaSchema);

/** What site.json carries: count is derived by the generator from the projects */
export const siteAreaSchema = areaSchema.extend({ count: z.number().int() });
export type Area = z.infer<typeof siteAreaSchema>;
