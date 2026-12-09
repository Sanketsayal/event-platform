
import { prisma } from "../config/database";
import { createEventSchema } from "../validators/event.validator";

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
