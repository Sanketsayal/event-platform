import { prisma } from "../config/database";
import { createEventSchema } from "../validators/event.validator";
import type { UpdateEventInput } from "../validators/event.validator";

type CreateEventInput = ReturnType<
  typeof createEventSchema.parse
>;

export const createEvent = async (
  organizationId: string,
  data: CreateEventInput
) => {
  const titleSlug = data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const slug = `${titleSlug}-${crypto.randomUUID().slice(0, 8)}`;

  return prisma.event.create({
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
};

// List events belonging to an organization
export const getOrganizationEvents = async (
  organizationId: string,
  page: number,
  limit: number,
  status?: "DRAFT" | "PUBLISHED" | "CANCELLED" | "COMPLETED"
) => {
  const where = {
    organizationId,
    ...(status ? { status } : {}),
  };

  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        startDate: true,
        endDate: true,
        timezone: true,
        venue: true,
        isOnline: true,
        status: true,
        createdAt: true,
        _count: {
          select: {
            registrations: {
              where: {
                status: "CONFIRMED",
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      skip: (page - 1) * limit,
      take: limit,
    }),

    prisma.event.count({ where }),
  ]);

  return {
    events,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get one event belonging to an organization
export const getOrganizationEventById = async (
  organizationId: string,
  eventId: string
) => {
  return prisma.event.findFirst({
    where: {
      id: eventId,
      organizationId,
    },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      startDate: true,
      endDate: true,
      timezone: true,
      venue: true,
      isOnline: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          registrations: true,
        },
      },
    },
  });
};

// Update an event only when it belongs to the organization
export const updateOrganizationEvent = async (
  organizationId: string,
  eventId: string,
  data: UpdateEventInput
) => {
  const existingEvent = await prisma.event.findFirst({
    where: {
      id: eventId,
      organizationId,
    },
  });

  if (!existingEvent) {
    return null;
  }

  const startDate = data.startDate ?? existingEvent.startDate;
  const endDate = data.endDate ?? existingEvent.endDate;

  if (endDate <= startDate) {
    throw new Error("End date must be after start date");
  }

  const isOnline = data.isOnline ?? existingEvent.isOnline;
  const venue = data.venue !== undefined
    ? data.venue
    : existingEvent.venue;

  if (!isOnline && !venue?.trim()) {
    throw new Error("Venue is required for in-person events");
  }

  return prisma.$transaction(async (tx) => {
    const result = await tx.event.updateMany({
      where: {
        id: eventId,
        organizationId,
      },
      data: {
        ...data,
        venue: isOnline ? null : venue,
      },
    });

    if (result.count === 0) {
      return null;
    }

    return tx.event.findFirst({
      where: {
        id: eventId,
        organizationId,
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
        updatedAt: true,
      },
    });
  });
};

// Delete an event only when it belongs to the organization
export const deleteOrganizationEvent = async (
  organizationId: string,
  eventId: string
) => {
  return prisma.$transaction(async (tx) => {
    const existingEvent = await tx.event.findFirst({
      where: {
        id: eventId,
        organizationId,
      },
      include: {
        _count: {
          select: {
            registrations: true,
          },
        },
      },
    });

    if (!existingEvent) {
      return null;
    }

    if (existingEvent._count.registrations > 0) {
      throw new Error(
        "Cannot delete an event that has registrations"
      );
    }

    const result = await tx.event.deleteMany({
      where: {
        id: eventId,
        organizationId,
      },
    });

    return result.count > 0;
  });
};