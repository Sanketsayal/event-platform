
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

  return {
    event,
    landingPage: landingPage ?? {
      id: null,
      eventId,
      sections: defaultLandingPageSections,
      theme: defaultLandingPageTheme,
      isPublished: false,
      publishedAt: null,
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
