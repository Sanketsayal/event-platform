
import { z } from "zod";

export const submitPublicRegistrationSchema = z
  .object({
    ticketCategoryId: z.string().uuid(),
    fullName: z.string().trim().min(2).max(150),
    email: z.string().trim().email().max(255),
    phone: z.string().trim().max(30).optional(),
    answers: z.record(z.string(), z.unknown()),
  })
  .strict();

export type SubmitPublicRegistrationInput = z.infer<
  typeof submitPublicRegistrationSchema
>;
