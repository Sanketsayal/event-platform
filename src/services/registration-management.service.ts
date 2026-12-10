
import { prisma } from "../config/database";

export type RegistrationListFilters = {
  page: number;
  limit: number;
  eventId?: string;
  categoryId?: string;
  status?: "CONFIRMED" | "CANCELLED";
  search?: string;
  fromDate?: Date;
  toDateExclusive?: Date;
};

function buildRegistrationWhere(
  organizationId: string,
  filters: RegistrationListFilters,
) {
  const {
    eventId,
    categoryId,
    status,
    search,
    fromDate,
    toDateExclusive,
  } = filters;

  return {
    event: {
      organizationId,
    },
    ...(eventId ? { eventId } : {}),
    ...(categoryId ? { ticketCategoryId: categoryId } : {}),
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
            {
              phone: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
    ...(fromDate || toDateExclusive
      ? {
          registeredAt: {
            ...(fromDate ? { gte: fromDate } : {}),
            ...(toDateExclusive ? { lt: toDateExclusive } : {}),
          },
        }
      : {}),
  };
}

const registrationSelect = {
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
} as const;

export class RegistrationNotFoundError extends Error {
  constructor() {
    super("Registration not found");
    this.name = "RegistrationNotFoundError";
  }
}

export class RegistrationAlreadyCancelledError extends Error {
  constructor() {
    super("This registration has already been cancelled");
    this.name = "RegistrationAlreadyCancelledError";
  }
}

export const getOrganizationRegistrations = async (
  organizationId: string,
  filters: RegistrationListFilters,
) => {
  const where = buildRegistrationWhere(organizationId, filters);
  const { page, limit } = filters;

  const [registrations, total] = await Promise.all([
    prisma.registration.findMany({
      where,
      select: registrationSelect,
      orderBy: {
        registeredAt: "desc",
      },
      skip: (page - 1) * limit,
      take: limit,
    }),

    prisma.registration.count({ where }),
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

export const exportOrganizationRegistrations = async (
  organizationId: string,
  filters: RegistrationListFilters,
) => {
  const where = buildRegistrationWhere(organizationId, filters);

  return prisma.registration.findMany({
    where,
    select: registrationSelect,
    orderBy: {
      registeredAt: "desc",
    },
  });
};

export const cancelOrganizationRegistration = async (
  organizationId: string,
  registrationId: string,
) => {
  return prisma.$transaction(async (tx) => {
    const registration = await tx.registration.findFirst({
      where: {
        id: registrationId,
        event: {
          organizationId,
        },
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!registration) {
      throw new RegistrationNotFoundError();
    }

    if (registration.status === "CANCELLED") {
      throw new RegistrationAlreadyCancelledError();
    }

    const result = await tx.registration.updateMany({
      where: {
        id: registrationId,
        status: "CONFIRMED",
        event: {
          organizationId,
        },
      },
      data: {
        status: "CANCELLED",
      },
    });

    if (result.count === 0) {
      throw new RegistrationAlreadyCancelledError();
    }

    return tx.registration.findFirst({
      where: {
        id: registrationId,
        event: {
          organizationId,
        },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        status: true,
        registeredAt: true,
        updatedAt: true,
        event: {
          select: {
            id: true,
            title: true,
          },
        },
        ticketCategory: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  });
};
