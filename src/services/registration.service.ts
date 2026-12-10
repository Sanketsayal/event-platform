
import { prisma } from "../config/database";

export interface RegistrationFilters {
  page: number;
  limit: number;
  eventId?: string;
  status?: "CONFIRMED" | "CANCELLED";
  search?: string;
}

export const getOrganizationRegistrations = async (
  organizationId: string,
  filters: RegistrationFilters,
) => {
  // If an event filter is supplied, first confirm that it belongs
  // to the authenticated organization.
  if (filters.eventId) {
    const event = await prisma.event.findFirst({
      where: {
        id: filters.eventId,
        organizationId,
      },
      select: {
        id: true,
      },
    });

    if (!event) return null;
  }

  const where = {
    event: {
      organizationId,
    },
    ...(filters.eventId ? { eventId: filters.eventId } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.search
      ? {
          OR: [
            {
              fullName: {
                contains: filters.search,
                mode: "insensitive" as const,
              },
            },
            {
              email: {
                contains: filters.search,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
  };

  const skip = (filters.page - 1) * filters.limit;

  const [registrations, total] = await Promise.all([
    prisma.registration.findMany({
      where,
      skip,
      take: filters.limit,
      orderBy: {
        registeredAt: "desc",
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        status: true,
        registeredAt: true,
        updatedAt: true,
        event: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
        ticketCategory: {
          select: {
            id: true,
            name: true,
          },
        },
        answers: {
          select: {
            id: true,
            value: true,
            field: {
              select: {
                id: true,
                label: true,
                type: true,
                position: true,
              },
            },
          },
        },
      },
    }),

    prisma.registration.count({ where }),
  ]);

  return {
    registrations,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
};
