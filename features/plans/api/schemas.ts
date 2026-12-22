import { z } from "zod";

export const planSchema = z.object({
  title: z.string().trim().min(1, "El título es obligatorio").max(120),
  description: z.string().trim().max(1000).optional(),
  location: z.string().trim().max(120).optional(),
  categories: z.array(z.string()).min(1, "Elige al menos una categoría"),
  date: z.string().min(1, "La fecha es obligatoria"),
  max_participants: z.number().int().min(2).max(50),
  is_private: z.boolean(),
  image_url: z.string().url().optional(),
});

export type PlanFormValues = z.infer<typeof planSchema>;
