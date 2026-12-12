
import { z } from "zod";

const optionalDate = z.union([z.null(), z.coerce.date()]);

const eventFields = {
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(5000),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  timezone: z.string().trim().min(1).max(100),
  venue: z.string().trim().max(255).nullable(),
  isOnline: z.boolean(),
};

const registrationFields = {
  maxRegistrations: z.number().int().positive().nullable().optional(),
  registrationOpensAt: optionalDate.optional(),
  registrationClosesAt: optionalDate.optional(),
  registrationsEnabled: z.boolean().optional(),
};

function validateRegistrationWindow(
  data: {
    registrationOpensAt?: Date | null;
    registrationClosesAt?: Date | null;
  },
  ctx: z.RefinementCtx,
) {
  if (
    data.registrationOpensAt &&
    data.registrationClosesAt &&
    data.registrationClosesAt <= data.registrationOpensAt
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["registrationClosesAt"],
      message: "Registration closing time must be after opening time",
    });
  }
}

export const createEventSchema = z
  .object({
    ...eventFields,
    ...registrationFields,
    registrationsEnabled: z.boolean().default(true),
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

    validateRegistrationWindow(data, ctx);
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
    ...registrationFields,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "At least one field must be provided",
      });
    }

    if (data.startDate && data.endDate && data.endDate <= data.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date must be after start date",
      });
    }

    if (
      data.isOnline === false &&
      data.venue !== undefined &&
      !data.venue?.trim()
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["venue"],
        message: "Venue is required for in-person events",
      });
    }

    validateRegistrationWindow(data, ctx);
  });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;
