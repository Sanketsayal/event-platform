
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
    where: { eventId },
    orderBy: { createdAt: "asc" },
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

    const updated = await tx.ticketCategory.update({
      where: {
        id: categoryId,
      },
      data: {
        name: data.name,
        description: data.description || null,
        capacity: data.capacity,
      },
      select: categorySelection,
    });

    return formatCategory(updated);
  });
};

export const deleteOrganizationTicketCategory = async (
  organizationId: string,
  eventId: string,
  categoryId: string,
) => {
  return prisma.$transaction(async (tx) => {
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

    await tx.ticketCategory.delete({
      where: {
        id: categoryId,
      },
    });

    return true;
  });
};
