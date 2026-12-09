
import bcrypt from "bcryptjs";
import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/database";
import type { z } from "zod";
import { registerSchema } from "../validators/auth.validator";

type RegisterInput = z.infer<typeof registerSchema>;

// Generate a URL-friendly slug from the organization name
const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
};

export const registerOrganization = async (input: RegisterInput) => {
  // Validate bcrypt's maximum input size
  if (Buffer.byteLength(input.password, "utf8") > 72) {
    throw new Error("Password cannot exceed 72 bytes");
  }

  // Check whether the email is already registered
  const existingUser = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  });

  if (existingUser) {
    throw new Error("Email is already registered");
  }

  // Hash the password
  const passwordHash = await bcrypt.hash(input.password, 12);

  // Generate a unique organization slug
  const baseSlug = generateSlug(input.organizationName);

  if (!baseSlug) {
    throw new Error("Organization name must contain letters or numbers");
  }

  let slug = baseSlug;
  let suffix = 1;

  while (
    await prisma.organization.findUnique({
      where: { slug },
      select: { id: true },
    })
  ) {
    slug = `${baseSlug}-${suffix}`;
    suffix++;
  }

  // Create organization and owner atomically
  try {
    const organization = await prisma.$transaction(async (tx) => {
      return tx.organization.create({
        data: {
          name: input.organizationName,
          slug,
          users: {
            create: {
              name: input.name,
              email: input.email,
              passwordHash,
              role: "OWNER",
            },
          },
        },
        include: {
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
      });
    });

    return {
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      owner: organization.users[0],
      createdAt: organization.createdAt,
    };
  } catch (error) {
    // Handle a concurrent duplicate email or slug registration
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error("Email or organization slug is already in use");
    }

    throw error;
  }
};

