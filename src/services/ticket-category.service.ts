
import { prisma } from "../config/database";
import type { CreateTicketCategoryInput } from "../validators/ticket-category.validator";

export class TicketCategoryCapacityError extends Error {
  constructor() {
    super("Capacity cannot be lower than confirmed registrations");
    this.name = "TicketCategoryCapacityError";
  }
}

export class TicketCategoryInUseError extends Error {
  constructor() {
    super("Cannot delete a category that has registrations");
    this.name = "TicketCategoryInUseError";
  }
}

const categorySelection = {
  id: true,
  eventId: true,
  name: true,
  description: true,
  capacity: true,
  createdAt: true,
  updatedAt: true,
  registrations: {
    where: {
      status: "CONFIRMED" as const,
    },
    select: {
      id: true,
    },
  },
};

const formatCategory = (category: {
  id: string;
  eventId: string;
  name: string;
  description: string | null;
  capacity: number;
  createdAt: Date;
  updatedAt: Date;
  registrations: { id: string }[];
}) => {
  const registered = category.registrations.length;

  return {
    id: category.id,
    eventId: category.eventId,
    name: category.name,
    description: category.description,
    capacity: category.capacity,
    registered,
    available: Math.max(0, category.capacity - registered),
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
};

export const getOrganizationTicketCategories = async (
  organizationId: string,
  eventId: string,
) => {
  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      organizationId,
    },
    select: {
      id: true,
    },
  });

  if (!event) return null;

  const categories = await prisma.ticketCategory.findMany({
    where: {
      eventId,
      event: {
        organizationId,
      },
    },
    orderBy: {
      createdAt: "asc",
    },
    select: categorySelection,
  });

  return categories.map(formatCategory);
};

export const createOrganizationTicketCategory = async (
  organizationId: string,
  eventId: string,
  data: CreateTicketCategoryInput,
) => {
  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      organizationId,
    },
    select: {
      id: true,
    },
  });

  if (!event) return null;

  const category = await prisma.ticketCategory.create({
    data: {
      eventId,
      name: data.name,
      description: data.description || null,
      capacity: data.capacity,
    },
    select: categorySelection,
  });

  return formatCategory(category);
};

export const updateOrganizationTicketCategory = async (
  organizationId: string,
  eventId: string,
  categoryId: string,
  data: CreateTicketCategoryInput,
) => {
  return prisma.$transaction(async (tx) => {
    // Lock the category row so registrations and capacity changes
    // cannot pass each other while checking available capacity.
    const lockedCategories = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "TicketCategory"
      WHERE "id" = ${categoryId}
        AND "eventId" = ${eventId}
      FOR UPDATE
    `;

    if (lockedCategories.length === 0) return null;

    const category = await tx.ticketCategory.findFirst({
      where: {
        id: categoryId,
        eventId,
        event: {
          organizationId,
        },
      },
      select: {
        id: true,
      },
    });

    if (!category) return null;

    const registered = await tx.registration.count({
      where: {
        ticketCategoryId: categoryId,
        status: "CONFIRMED",
      },
    });

    if (data.capacity < registered) {
      throw new TicketCategoryCapacityError();
    }

    const updated = await tx.ticketCategory.updateMany({
      where: {
        id: categoryId,
        eventId,
        event: {
          organizationId,
        },
      },
      data: {
        name: data.name,
        description: data.description || null,
        capacity: data.capacity,
      },
    });

    if (updated.count === 0) return null;

    const updatedCategory = await tx.ticketCategory.findFirst({
      where: {
        id: categoryId,
        eventId,
        event: {
          organizationId,
        },
      },
      select: categorySelection,
    });

    if (!updatedCategory) return null;

    return formatCategory(updatedCategory);
  });
};

export const deleteOrganizationTicketCategory = async (
  organizationId: string,
  eventId: string,
  categoryId: string,
) => {
  return prisma.$transaction(async (tx) => {
    // Use the same row lock as public registration.
    // This prevents deletion while a registration is being created.
    const lockedCategories = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "TicketCategory"
      WHERE "id" = ${categoryId}
        AND "eventId" = ${eventId}
      FOR UPDATE
    `;

    if (lockedCategories.length === 0) return null;

    const category = await tx.ticketCategory.findFirst({
      where: {
        id: categoryId,
        eventId,
        event: {
          organizationId,
        },
      },
      select: {
        id: true,
      },
    });

    if (!category) return null;

    const registrationCount = await tx.registration.count({
      where: {
        ticketCategoryId: categoryId,
      },
    });

    if (registrationCount > 0) {
      throw new TicketCategoryInUseError();
    }

    const deleted = await tx.ticketCategory.deleteMany({
      where: {
        id: categoryId,
        eventId,
        event: {
          organizationId,
        },
      },
    });

    return deleted.count > 0;
  });
};
