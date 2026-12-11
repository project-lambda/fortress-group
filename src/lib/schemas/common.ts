import { z } from "zod";

/** kebab-case, unique per collection, also the file name under content/<collection>/ */
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slugSchema = z.string().regex(SLUG_RE, "Use lowercase letters, numbers and single hyphens");

/** `/images/<file>` under public/, or an absolute URL */
export const imageSchema = z.string().min(1);
export const nullableImageSchema = imageSchema.nullable();

/** YYYY-MM-DD */
export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

/** Paragraphs: edited as one textarea split on blank lines */
export const paragraphsSchema = z.array(z.string());

/** Header copy shared by every editorial page: eyebrow, "title" + gold "accent", background image */
export const pageHeaderSchema = z.object({
  eyebrow: z.string(),
  title: z.string(),
  accent: z.string(),
  image: imageSchema,
});
