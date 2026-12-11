import { z } from "zod";

export const LEAD_STATUSES = ["new", "contacted", "visit-booked", "won", "lost", "spam"] as const;
export const leadStatusSchema = z.enum(LEAD_STATUSES);
export type LeadStatus = z.infer<typeof leadStatusSchema>;

/** Payload of POST /api/lead; stored as an issue in the private back-office repo */
export const leadSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  phone: z.string().trim().regex(/^[+\d][\d\s\-()]{6,}$/, "Please enter a valid phone number").max(40),
  email: z.string().trim().email("Please enter a valid email").max(160).optional().or(z.literal("")),
  project: z.string().trim().max(160).optional(),
  message: z.string().trim().max(2000).optional(),
  source: z.string().trim().max(200).default("website"),
});
export type Lead = z.infer<typeof leadSchema>;
