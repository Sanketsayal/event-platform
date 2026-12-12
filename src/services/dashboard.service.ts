import { prisma } from "../config/database";

// Get organization details and dashboard statistics
export const getDashboardOverview = async (organizationId: string) => {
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
export const getOrganizationEvents = async (organizationId: string) => {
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
export const getRecentRegistrations = async (organizationId: string) => {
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
export const getDashboardAnalytics = async (organizationId: string) => {
  const now = new Date();

  // Start of the current UTC day.
  const todayStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setUTCDate(tomorrowStart.getUTCDate() + 1);

  // Existing seven-day trend.
  const trendStartDate = new Date(todayStart);
  trendStartDate.setUTCDate(trendStartDate.getUTCDate() - 6);

  // Current 30-day period: today and previous 29 days.
  const currentPeriodStart = new Date(todayStart);
  currentPeriodStart.setUTCDate(currentPeriodStart.getUTCDate() - 29);

  // Previous 30-day period.
  const previousPeriodStart = new Date(currentPeriodStart);
  previousPeriodStart.setUTCDate(previousPeriodStart.getUTCDate() - 30);

  const [
    confirmedRegistrations,
    cancelledRegistrations,
    events,
    recentRegistrations,
    currentPeriodCount,
    previousPeriodCount,
    monthlyRegistrations,
    topEventRegistrations,
  ] = await Promise.all([
    prisma.registration.count({
      where: {
        event: { organizationId },
        status: "CONFIRMED",
      },
    }),

    prisma.registration.count({
      where: {
        event: { organizationId },
        status: "CANCELLED",
      },
    }),

    prisma.event.findMany({
      where: { organizationId },
      select: {
        id: true,
        title: true,
        status: true,
        maxRegistrations: true,
        ticketCategories: {
          select: { capacity: true },
        },
        _count: {
          select: {
            registrations: {
              where: { status: "CONFIRMED" },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),

    prisma.registration.findMany({
      where: {
        event: { organizationId },
        status: "CONFIRMED",
        registeredAt: { gte: trendStartDate },
      },
      select: { registeredAt: true },
    }),

    prisma.registration.count({
      where: {
        event: { organizationId },
        status: "CONFIRMED",
        registeredAt: {
          gte: currentPeriodStart,
          lt: tomorrowStart,
        },
      },
    }),

    prisma.registration.count({
      where: {
        event: { organizationId },
        status: "CONFIRMED",
        registeredAt: {
          gte: previousPeriodStart,
          lt: currentPeriodStart,
        },
      },
    }),

    prisma.$queryRaw<Array<{ date: Date; registrations: number }>>`
      SELECT
        DATE_TRUNC('day', r."registeredAt") AS date,
        COUNT(*)::int AS registrations
      FROM "Registration" r
      INNER JOIN "Event" e ON e.id = r."eventId"
      WHERE
        e."organizationId" = ${organizationId}
        AND r.status = 'CONFIRMED'
        AND r."registeredAt" >= ${currentPeriodStart}
        AND r."registeredAt" < ${tomorrowStart}
      GROUP BY DATE_TRUNC('day', r."registeredAt")
      ORDER BY date ASC
    `,

    prisma.registration.groupBy({
      by: ["eventId"],
      where: {
        event: { organizationId },
        status: "CONFIRMED",
        registeredAt: { gte: currentPeriodStart, lt: tomorrowStart },
      },
      _count: { eventId: true },
      orderBy: {
        _count: { eventId: "desc" },
      },
      take: 5,
    }),
  ]);

  const totalRegistrations = confirmedRegistrations + cancelledRegistrations;

  // Effective event capacity.
  const eventPerformance = events.map((event) => {
    const categoryCapacity = event.ticketCategories.reduce(
      (total, category) => total + category.capacity,
      0,
    );

    const capacity =
      event.maxRegistrations === null
        ? categoryCapacity
        : Math.min(event.maxRegistrations, categoryCapacity);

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
    0,
  );

  // Existing seven-day registration trend.
  const registrationTrend = Array.from({ length: 7 }, (_, index) => {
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
  });

  const trendByDate = new Map(registrationTrend.map((day) => [day.date, day]));

  for (const registration of recentRegistrations) {
    const date = registration.registeredAt.toISOString().slice(0, 10);
    const day = trendByDate.get(date);

    if (day) {
      day.registrations += 1;
    }
  }

  // New 30-day registration trend.
  const monthlyTrend = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(currentPeriodStart);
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
  });

  const monthlyTrendByDate = new Map(
    monthlyTrend.map((day) => [day.date, day]),
  );

  for (const registration of monthlyRegistrations) {
    const date = registration.date.toISOString().slice(0, 10);
    const day = monthlyTrendByDate.get(date);

    if (day) {
      day.registrations = registration.registrations;
    }
  }

  // Growth comparison.
  const growthPercentage =
    previousPeriodCount > 0
      ? Number(
          (
            ((currentPeriodCount - previousPeriodCount) / previousPeriodCount) *
            100
          ).toFixed(1),
        )
      : currentPeriodCount > 0
        ? null
        : 0;

  // Resolve event names for the top five results.
  const topEventIds = topEventRegistrations.map((event) => event.eventId);

  const topEvents = topEventIds.length
    ? await prisma.event.findMany({
        where: {
          organizationId,
          id: { in: topEventIds },
        },
        select: {
          id: true,
          title: true,
        },
      })
    : [];

  const eventTitleById = new Map(
    topEvents.map((event) => [event.id, event.title]),
  );

  const topPerformingEvents = topEventRegistrations.map((event) => ({
    eventId: event.eventId,
    title: eventTitleById.get(event.eventId) ?? "Unknown event",
    registrations: event._count.eventId,
  }));

  return {
    summary: {
      totalRegistrations,
      confirmedRegistrations,
      cancelledRegistrations,
      totalCapacity,
      remainingCapacity: Math.max(totalCapacity - confirmedRegistrations, 0),
      utilizationPercentage:
        totalCapacity > 0
          ? Number(((confirmedRegistrations / totalCapacity) * 100).toFixed(1))
          : 0,
    },
    registrationTrend,
    eventPerformance,
    monthlyTrend,
    periodComparison: {
      currentPeriodRegistrations: currentPeriodCount,
      previousPeriodRegistrations: previousPeriodCount,
      growthPercentage,
    },
    topPerformingEvents,
  };
};
