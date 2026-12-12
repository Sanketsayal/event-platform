
import { prisma } from "../config/database";
import { createEventSchema } from "../validators/event.validator";
import type { UpdateEventInput } from "../validators/event.validator";

type CreateEventInput = ReturnType<
  typeof createEventSchema.parse
>;

export class EventRegistrationLimitError extends Error {
  constructor() {
    super("Maximum registrations cannot be lower than confirmed registrations");
    this.name = "EventRegistrationLimitError";
  }
}

export class EventRegistrationWindowError extends Error {
  constructor() {
    super("Registration closing time must be after opening time");
    this.name = "EventRegistrationWindowError";
  }
}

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
      maxRegistrations: data.maxRegistrations ?? null,
      registrationOpensAt: data.registrationOpensAt ?? null,
      registrationClosesAt: data.registrationClosesAt ?? null,
      registrationsEnabled: data.registrationsEnabled,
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
      maxRegistrations: true,
      registrationOpensAt: true,
      registrationClosesAt: true,
      registrationsEnabled: true,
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
        maxRegistrations: true,
        registrationOpensAt: true,
        registrationClosesAt: true,
        registrationsEnabled: true,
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

// Get one event belonging to the organization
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
      maxRegistrations: true,
      registrationOpensAt: true,
      registrationClosesAt: true,
      registrationsEnabled: true,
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
  return prisma.$transaction(async (tx) => {
    // Serialize event updates with public registrations.
    const lockedEvents = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "Event"
      WHERE "id" = ${eventId}
        AND "organizationId" = ${organizationId}
      FOR UPDATE
    `;

    if (lockedEvents.length === 0) {
      return null;
    }

    const existingEvent = await tx.event.findFirst({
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

    const registrationOpensAt =
      data.registrationOpensAt !== undefined
        ? data.registrationOpensAt
        : existingEvent.registrationOpensAt;

    const registrationClosesAt =
      data.registrationClosesAt !== undefined
        ? data.registrationClosesAt
        : existingEvent.registrationClosesAt;

    if (
      registrationOpensAt &&
      registrationClosesAt &&
      registrationClosesAt <= registrationOpensAt
    ) {
      throw new EventRegistrationWindowError();
    }

    const maxRegistrations =
      data.maxRegistrations !== undefined
        ? data.maxRegistrations
        : existingEvent.maxRegistrations;

    if (maxRegistrations !== null && maxRegistrations !== undefined) {
      const confirmedRegistrations = await tx.registration.count({
        where: {
          eventId,
          status: "CONFIRMED",
        },
      });

      if (maxRegistrations < confirmedRegistrations) {
        throw new EventRegistrationLimitError();
      }
    }

    const isOnline = data.isOnline ?? existingEvent.isOnline;
    const venue = data.venue !== undefined
      ? data.venue
      : existingEvent.venue;

    if (!isOnline && !venue?.trim()) {
      throw new Error("Venue is required for in-person events");
    }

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
        maxRegistrations: true,
        registrationOpensAt: true,
        registrationClosesAt: true,
        registrationsEnabled: true,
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
