
import { z } from "zod";

export const createTicketCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(500).optional(),
    capacity: z.number().int().positive(),
  })
  .strict();

export const updateTicketCategorySchema =
  createTicketCategorySchema;

export type CreateTicketCategoryInput = z.infer<
  typeof createTicketCategorySchema
>;
