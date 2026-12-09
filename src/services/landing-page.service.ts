
import { Prisma } from "../generated/prisma/client";

import { prisma } from "../config/database";

import {
  defaultLandingPageSections,
  defaultLandingPageTheme,
} from "../config/landing-page.defaults";

import type { UpdateLandingPageInput } from "../validators/landing-page.validator";

// Retrieve landing page configuration
export const getLandingPage = async (
  organizationId: string,
  eventId: string
) => {
  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      organizationId,
    },
    select: {
      id: true,
      title: true,
      slug: true,
    },
  });

  if (!event) {
    return null;
  }

  const landingPage = await prisma.landingPage.findUnique({
    where: {
      eventId,
    },
  });

  // Return defaults when no landing page exists yet
  if (!landingPage) {
    return {
      event,
      landingPage: {
        id: null,
        eventId,
        sections: defaultLandingPageSections,
        theme: defaultLandingPageTheme,
        isPublished: false,
        publishedAt: null,
      },
    };
  }

  // Merge missing default sections with saved sections.
  // Existing sections and their content are preserved.
  const savedSections = Array.isArray(landingPage.sections)
    ? (landingPage.sections as unknown as typeof defaultLandingPageSections)
    : [];

  const savedSectionIds = new Set(
    savedSections.map((section) => section.id)
  );

  const missingSections = defaultLandingPageSections
    .filter((section) => !savedSectionIds.has(section.id))
    .map((section) => ({
      ...section,
      order: section.order,
    }));

  const mergedSections = [
    ...savedSections,
    ...missingSections,
  ]
    .sort((a, b) => a.order - b.order)
    .map((section, index) => ({
      ...section,
      order: index,
    }));

  return {
    event,
    landingPage: {
      ...landingPage,
      sections: mergedSections,
      theme: landingPage.theme ?? defaultLandingPageTheme,
    },
  };
};

// Create or update landing page configuration
export const saveLandingPage = async (
  organizationId: string,
  eventId: string,
  data: UpdateLandingPageInput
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

  if (!event) {
    return null;
  }

  const landingPage = await prisma.landingPage.upsert({
    where: {
      eventId,
    },
    create: {
      eventId,
      sections: data.sections as Prisma.InputJsonValue,
      theme: data.theme as Prisma.InputJsonValue,
    },
    update: {
      sections: data.sections as Prisma.InputJsonValue,
      theme: data.theme as Prisma.InputJsonValue,
    },
  });

  return landingPage;
};

// Publish an event and its landing page
export const publishLandingPage = async (
  organizationId: string,
  eventId: string
) => {
  return prisma.$transaction(async (transaction) => {
    const event = await transaction.event.findFirst({
      where: {
        id: eventId,
        organizationId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!event) {
      return { error: "EVENT_NOT_FOUND" as const };
    }

    const landingPage = await transaction.landingPage.findUnique({
      where: {
        eventId,
      },
      select: {
        id: true,
      },
    });

    if (!landingPage) {
      return { error: "LANDING_PAGE_NOT_FOUND" as const };
    }

    const publishedAt = new Date();

    await transaction.landingPage.update({
      where: {
        eventId,
      },
      data: {
        isPublished: true,
        publishedAt,
      },
    });

    const updatedEvent = await transaction.event.update({
      where: {
        id: eventId,
      },
      data: {
        status: "PUBLISHED",
      },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
      },
    });

    return {
      error: null,
      event: updatedEvent,
      publishedAt,
    };
  });
};

// Unpublish an event and its landing page
export const unpublishLandingPage = async (
  organizationId: string,
  eventId: string
) => {
  return prisma.$transaction(async (transaction) => {
    const event = await transaction.event.findFirst({
      where: {
        id: eventId,
        organizationId,
      },
      select: {
        id: true,
      },
    });

    if (!event) {
      return { error: "EVENT_NOT_FOUND" as const };
    }

    const landingPage = await transaction.landingPage.findUnique({
      where: {
        eventId,
      },
      select: {
        id: true,
      },
    });

    if (!landingPage) {
      return { error: "LANDING_PAGE_NOT_FOUND" as const };
    }

    await transaction.landingPage.update({
      where: {
        eventId,
      },
      data: {
        isPublished: false,
        publishedAt: null,
      },
    });

    const updatedEvent = await transaction.event.update({
      where: {
        id: eventId,
      },
      data: {
        status: "DRAFT",
      },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
      },
    });

    return {
      error: null,
      event: updatedEvent,
    };
  });
};
