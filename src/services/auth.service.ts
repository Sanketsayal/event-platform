import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/database";
import type { z } from "zod";
import {
  registerSchema,
  loginSchema,
} from "../validators/auth.validator";

type RegisterInput = z.infer<typeof registerSchema>;
type LoginInput = z.infer<typeof loginSchema>;

// Generate a URL-friendly slug from the organization name
const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
};

export const registerOrganization = async (input: RegisterInput) => {
  if (Buffer.byteLength(input.password, "utf8") > 72) {
    throw new Error("Password cannot exceed 72 bytes");
  }

  const existingUser = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  });

  if (existingUser) {
    throw new Error("Email is already registered");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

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
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error("Email or organization slug is already in use");
    }

    throw error;
  }
};

// Authenticate a user and generate a JWT
export const loginUser = async (input: LoginInput) => {
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
    include: {
      organization: {
        select: {
          id: true,
          name: true,
          slug: true,
          logoUrl: true,
        },
      },
    },
  });

  // Use the same error for unknown email and incorrect password
  if (!user) {
    throw new Error("Invalid email or password");
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw new Error("Invalid email or password");
  }

  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not configured");
  }

  const token = jwt.sign(
    {
      organizationId: user.organizationId,
      role: user.role,
    },
    jwtSecret,
    {
      subject: user.id,
      expiresIn: "1d",
    }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      organization: user.organization,
    },
  };
};