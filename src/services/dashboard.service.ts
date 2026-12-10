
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

// Get registration analytics for an organization
export const getDashboardAnalytics = async (
  organizationId: string
) => {
  // Calculate the start of the current UTC day.
  const today = new Date();
  const todayStart = new Date(
    Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate()
    )
  );

  // Include today and the previous six days.
  const trendStartDate = new Date(todayStart);
  trendStartDate.setUTCDate(trendStartDate.getUTCDate() - 6);

  const [
    confirmedRegistrations,
    cancelledRegistrations,
    events,
    recentRegistrations,
  ] = await Promise.all([
    prisma.registration.count({
      where: {
        event: {
          organizationId,
        },
        status: "CONFIRMED",
      },
    }),

    prisma.registration.count({
      where: {
        event: {
          organizationId,
        },
        status: "CANCELLED",
      },
    }),

    prisma.event.findMany({
      where: {
        organizationId,
      },
      select: {
        id: true,
        title: true,
        status: true,
        ticketCategories: {
          select: {
            capacity: true,
          },
        },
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
    }),

    prisma.registration.findMany({
      where: {
        event: {
          organizationId,
        },
        status: "CONFIRMED",
        registeredAt: {
          gte: trendStartDate,
        },
      },
      select: {
        registeredAt: true,
      },
    }),
  ]);

  const totalRegistrations =
    confirmedRegistrations + cancelledRegistrations;

  const eventPerformance = events.map((event) => {
    const capacity = event.ticketCategories.reduce(
      (total, category) => total + category.capacity,
      0
    );

    const confirmedCount = event._count.registrations;

    return {
      id: event.id,
      title: event.title,
      status: event.status,
      confirmedRegistrations: confirmedCount,
      capacity,
      remainingCapacity: Math.max(capacity - confirmedCount, 0),
      utilizationPercentage:
        capacity > 0
          ? Number(((confirmedCount / capacity) * 100).toFixed(1))
          : 0,
    };
  });

  const totalCapacity = eventPerformance.reduce(
    (total, event) => total + event.capacity,
    0
  );

  // Initialize all seven days so days without registrations show zero.
  const registrationTrend = Array.from(
    { length: 7 },
    (_, index) => {
      const date = new Date(trendStartDate);
      date.setUTCDate(date.getUTCDate() + index);

      return {
        date: date.toISOString().slice(0, 10),
        label: date.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          timeZone: "UTC",
        }),
        registrations: 0,
      };
    }
  );

  const trendByDate = new Map(
    registrationTrend.map((day) => [day.date, day])
  );

  for (const registration of recentRegistrations) {
    const date = registration.registeredAt
      .toISOString()
      .slice(0, 10);

    const day = trendByDate.get(date);

    if (day) {
      day.registrations += 1;
    }
  }

  return {
    summary: {
      totalRegistrations,
      confirmedRegistrations,
      cancelledRegistrations,
      totalCapacity,
      remainingCapacity: Math.max(
        totalCapacity - confirmedRegistrations,
        0
      ),
      utilizationPercentage:
        totalCapacity > 0
          ? Number(
              (
                (confirmedRegistrations / totalCapacity) *
                100
              ).toFixed(1)
            )
          : 0,
    },
    registrationTrend,
    eventPerformance,
  };
};
