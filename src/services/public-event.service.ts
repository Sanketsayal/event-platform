
import { prisma } from "../config/database";

export const getPublishedEventBySlug = async (slug: string) => {
  return prisma.event.findFirst({
    where: {
      slug,
      status: "PUBLISHED",
      landingPage: {
        is: {
          isPublished: true,
        },
      },
    },
    select: {
      title: true,
      description: true,
      slug: true,
      startDate: true,
      endDate: true,
      timezone: true,
      venue: true,
      isOnline: true,
      landingPage: {
        select: {
          sections: true,
          theme: true,
        },
      },
    },
  });
};

export const getPublicRegistrationDetailsBySlug = async (
  slug: string,
) => {
  const event = await prisma.event.findFirst({
    where: {
      slug,
      status: "PUBLISHED",
      landingPage: {
        is: {
          isPublished: true,
        },
      },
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
      registrationForm: {
        select: {
          title: true,
          fields: {
            orderBy: {
              position: "asc",
            },
            select: {
              id: true,
              label: true,
              type: true,
              required: true,
              options: true,
              position: true,
            },
          },
        },
      },
      registrations: {
        where: {
          status: "CONFIRMED",
        },
        select: {
          id: true,
        },
      },
      ticketCategories: {
        orderBy: {
          createdAt: "asc",
        },
        select: {
          id: true,
          name: true,
          description: true,
          capacity: true,
          registrations: {
            where: {
              status: "CONFIRMED",
            },
            select: {
              id: true,
            },
          },
        },
      },
    },
  });

  if (!event) {
    return null;
  }

  const now = new Date();
  const eventRegistered = event.registrations.length;

  const hasNotOpened =
    event.registrationOpensAt !== null &&
    now < event.registrationOpensAt;

  const hasClosed =
    event.registrationClosesAt !== null &&
    now >= event.registrationClosesAt;

  const eventIsFull =
    event.maxRegistrations !== null &&
    eventRegistered >= event.maxRegistrations;

  const registrationIsOpen =
    event.registrationsEnabled &&
    !hasNotOpened &&
    !hasClosed &&
    !eventIsFull;

  let registrationMessage: string | null = null;

  if (!event.registrationsEnabled) {
    registrationMessage = "Registration is currently closed by the organizer";
  } else if (hasNotOpened) {
    registrationMessage = "Registration has not opened yet";
  } else if (hasClosed) {
    registrationMessage = "Registration is closed";
  } else if (eventIsFull) {
    registrationMessage = "This event has reached its registration limit";
  }

  return {
    id: event.id,
    title: event.title,
    description: event.description,
    slug: event.slug,
    startDate: event.startDate,
    endDate: event.endDate,
    timezone: event.timezone,
    venue: event.venue,
    isOnline: event.isOnline,

    registrationAvailability: {
      maxRegistrations: event.maxRegistrations,
      registered: eventRegistered,
      available:
        event.maxRegistrations === null
          ? null
          : Math.max(0, event.maxRegistrations - eventRegistered),
      opensAt: event.registrationOpensAt,
      closesAt: event.registrationClosesAt,
      isOpen: registrationIsOpen,
      message: registrationMessage,
    },

    registrationForm: event.registrationForm,

    ticketCategories: event.ticketCategories.map((category) => {
      const registered = category.registrations.length;

      return {
        id: category.id,
        name: category.name,
        description: category.description,
        capacity: category.capacity,
        registered,
        available: Math.max(0, category.capacity - registered),
      };
    }),
  };
};
