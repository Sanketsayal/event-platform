import { prisma } from "../config/database";

export type RegistrationListFilters = {
  page: number;
  limit: number;
  eventId?: string;
  status?: "CONFIRMED" | "CANCELLED";
  search?: string;
};

export const getOrganizationRegistrations = async (
  organizationId: string,
  filters: RegistrationListFilters,
) => {
  const { page, limit, eventId, status, search } = filters;

  const where = {
    event: {
      organizationId,
    },
    ...(eventId ? { eventId } : {}),
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            {
              fullName: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              email: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
  };

  const [registrations, total] = await Promise.all([
    prisma.registration.findMany({
      where,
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
                required: true,
                position: true,
              },
            },
          },
        },
      },
      orderBy: {
        registeredAt: "desc",
      },
      skip: (page - 1) * limit,
      take: limit,
    }),

    prisma.registration.count({
      where,
    }),
  ]);

  return {
    registrations,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};