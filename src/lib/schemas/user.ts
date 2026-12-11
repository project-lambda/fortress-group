import { z } from "zod";

export const USER_ROLES = ["owner", "editor"] as const;
export const userRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof userRoleSchema>;

/** One entry of users.json in the private back-office repo */
export const userSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  name: z.string().min(1),
  passwordHash: z.string().min(1),
  role: userRoleSchema,
  createdAt: z.string(),
});
export type User = z.infer<typeof userSchema>;
export const usersSchema = z.array(userSchema);

/** What the session cookie and the admin UI see: never the hash */
export const sessionUserSchema = userSchema.omit({ passwordHash: true });
export type SessionUser = z.infer<typeof sessionUserSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid e-mail address"),
  password: z.string().min(1, "Enter your password"),
});
