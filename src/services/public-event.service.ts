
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
