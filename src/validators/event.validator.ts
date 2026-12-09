
import { z } from "zod";

const eventFields = {
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(5000),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  timezone: z.string().trim().min(1).max(100),
  venue: z.string().trim().max(255).nullable(),
  isOnline: z.boolean(),
};

export const createEventSchema = z
  .object({
    ...eventFields,
    timezone: eventFields.timezone.default("Asia/Kolkata"),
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

export const updateEventSchema = z
  .object({
    title: eventFields.title.optional(),
    description: eventFields.description.optional(),
    startDate: eventFields.startDate.optional(),
    endDate: eventFields.endDate.optional(),
    timezone: eventFields.timezone.optional(),
    venue: eventFields.venue.optional(),
    isOnline: eventFields.isOnline.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "At least one field must be provided",
      });
    }

    if (
      data.startDate &&
      data.endDate &&
      data.endDate <= data.startDate
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be after start date",
      });
    }

    if (data.isOnline === false && data.venue !== undefined && !data.venue?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["venue"],
        message: "Venue is required for in-person events",
      });
    }
  });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;
