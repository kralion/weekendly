import { z } from "zod";

export const profileSchema = z.object({
  username: z.string().trim().min(1, "El usuario es obligatorio").max(40),
  bio: z.string().trim().max(300).optional(),
  phone: z.string().trim().max(15).optional(),
  residency: z.string().trim().max(80).optional(),
  ig_username: z.string().trim().max(40).optional(),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;
