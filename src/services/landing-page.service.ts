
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
