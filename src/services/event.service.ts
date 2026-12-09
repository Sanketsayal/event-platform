
import { randomUUID } from "node:crypto";

import { prisma } from "../config/database";
import { createEventSchema } from "../validators/event.validator";

type CreateEventInput = ReturnType<
  typeof createEventSchema.parse
>;

export const createEvent = async (
  organizationId: string,
  data: CreateEventInput
) => {
  // Generate a URL-friendly slug with a unique suffix.
  const titleSlug = data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const slug = `${titleSlug}-${randomUUID().slice(0, 8)}`;

  const event = await prisma.event.create({
    data: {
      organizationId,
      title: data.title,
      description: data.description,
      slug,
      startDate: data.startDate,
      endDate: data.endDate,
      timezone: data.timezone,
      venue: data.isOnline ? null : data.venue,
      isOnline: data.isOnline,
      status: "DRAFT",
    },
    select: {
      id: true,
      title: true,
      description: true,
      slug: true,
      startDate: true,
      endDate: true,
      timezone: true,
      venue: true,
      isOnline: true,
      status: true,
      createdAt: true,
    },
  });

  return event;
};

