import { z } from "zod";

export const createEventSchema = z
  .object({
    title: z.string().trim().min(3).max(150),

    description: z.string().trim().min(10).max(5000),

    startDate: z.coerce.date(),

    endDate: z.coerce.date(),

    timezone: z.string().trim().min(1).max(100).default("Asia/Kolkata"),

    venue: z.string().trim().max(255).optional(),

    isOnline: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.endDate <= data.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be after start date",
      });
    }

    if (!data.isOnline && !data.venue?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["venue"],
        message: "Venue is required for in-person events",
      });
    }
  });
