import { z } from "zod";
import { nullableImageSchema } from "./common.ts";

export const statSchema = z.object({ value: z.number(), suffix: z.string(), label: z.string() });
export type Stat = z.infer<typeof statSchema>;

/** content/settings.json */
export const settingsSchema = z.object({
  seo: z.object({ title: z.string(), description: z.string(), ogImage: nullableImageSchema }),
  defaultTheme: z.enum(["dark", "light"]),
  splash: z.object({ enabled: z.boolean(), eyebrow: z.string(), words: z.array(z.string()) }),
  announcement: z.object({ enabled: z.boolean(), text: z.string(), href: z.string() }),
  stats: z.array(statSchema),
  hero: z.object({
    eyebrow: z.string(),
    title: z.string(),
    accent: z.string(),
    subtitle: z.string(),
    ctaLabel: z.string(),
    ctaHref: z.string(),
  }),
});
export type Settings = z.infer<typeof settingsSchema>;
