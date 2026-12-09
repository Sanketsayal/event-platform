import { prisma } from "../config/database";

// Get organization details and dashboard statistics
export const getDashboardOverview = async (
  organizationId: string
) => {
  const [
    organization,
    totalEvents,
    publishedEvents,
    draftEvents,
    totalRegistrations,
  ] = await Promise.all([
    prisma.organization.findUnique({
      where: {
        id: organizationId,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        createdAt: true,
      },
    }),

    prisma.event.count({
      where: {
        organizationId,
      },
    }),

    prisma.event.count({
      where: {
        organizationId,
        status: "PUBLISHED",
      },
    }),

    prisma.event.count({
      where: {
        organizationId,
        status: "DRAFT",
      },
    }),

    prisma.registration.count({
      where: {
        event: {
          organizationId,
        },
        status: "CONFIRMED",
      },
    }),
  ]);

  if (!organization) {
    throw new Error("Organization not found");
  }

  return {
    organization,
    statistics: {
      totalEvents,
      publishedEvents,
      draftEvents,
      totalRegistrations,
    },
  };
};

// Get all events belonging to an organization
export const getOrganizationEvents = async (
  organizationId: string
) => {
  return prisma.event.findMany({
    where: {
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
  });
};

// Get recent registrations across an organization's events
export const getRecentRegistrations = async (
  organizationId: string
) => {
  return prisma.registration.findMany({
    where: {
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
      event: {
        select: {
          id: true,
          title: true,
        },
      },
      ticketCategory: {
        select: {
          name: true,
        },
      },
    },
    orderBy: {
      registeredAt: "desc",
    },
    take: 10,
  });
};