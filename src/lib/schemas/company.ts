import { z } from "zod";

/** content/company.json */
export const companySchema = z.object({
  name: z.string().min(1),
  tagline: z.string(),
  about: z.string(),
  mission: z.string(),
  vision: z.string(),
  phone: z.string(),
  phone2: z.string(),
  email: z.string(),
  /** digits only, international format without "+", used for wa.me links */
  whatsapp: z.string(),
  address: z.string(),
  socials: z.object({
    facebook: z.string(),
    instagram: z.string(),
    linkedin: z.string(),
    youtube: z.string(),
    tiktok: z.string().optional(),
    whatsapp: z.string(),
  }),
  sisterConcerns: z.array(z.string()),
  /** YouTube video id for the film section */
  videoId: z.string(),
  /** free-text query for the Google Maps embed on the contact page */
  mapQuery: z.string(),
});
export type Company = z.infer<typeof companySchema>;

/** content/values.json: [{t,d}] */
export const valueSchema = z.object({ t: z.string().min(1), d: z.string() });
export type Value = z.infer<typeof valueSchema>;
export const valuesSchema = z.array(valueSchema);
