
import { prisma } from "../config/database";
import type { UpdateOrganizationInput } from "../validators/organization.validator";

export const getOrganizationSettings = async (
  userId: string,
  organizationId: string,
) => {
  return prisma.user.findFirst({
    where: {
      id: userId,
      organizationId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
          logoUrl: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  });
};

export const updateOrganizationSettings = async (
  organizationId: string,
  input: UpdateOrganizationInput,
) => {
  return prisma.organization.update({
    where: {
      id: organizationId,
    },
    data: {
      name: input.name,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      updatedAt: true,
    },
  });
};
