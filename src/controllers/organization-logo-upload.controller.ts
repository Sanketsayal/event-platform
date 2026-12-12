
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type { Request, Response, NextFunction } from "express";
import { v2 as cloudinary } from "cloudinary";

import { prisma } from "../config/database";

const detectImageExtension = (buffer: Buffer): string | null => {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return ".jpg";
  }

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    )
  ) {
    return ".png";
  }

  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return ".webp";
  }

  return null;
};

const uploadToCloudinary = async (
  buffer: Buffer,
  organizationId: string,
): Promise<string> => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `event-platform/organizations/${organizationId}`,
        resource_type: "image",
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary upload failed"));
          return;
        }

        resolve(result.secure_url);
      },
    );

    uploadStream.end(buffer);
  });
};

const saveLocally = async (
  buffer: Buffer,
  extension: string,
): Promise<string> => {
  const uploadDirectory = path.resolve(process.cwd(), "uploads");

  await mkdir(uploadDirectory, { recursive: true });

  const filename = `${randomUUID()}${extension}`;

  await writeFile(
    path.join(uploadDirectory, filename),
    buffer,
    { flag: "wx" },
  );

  return `/uploads/${filename}`;
};

export const uploadOrganizationLogoController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!["OWNER", "ADMIN"].includes(req.user!.role)) {
      res.status(403).json({
        message: "You do not have permission to update organization settings",
      });
      return;
    }

    if (!req.file) {
      res.status(400).json({
        message: "Please select an image to upload",
      });
      return;
    }

    const extension = detectImageExtension(req.file.buffer);

    if (!extension) {
      res.status(400).json({
        message: "The uploaded file is not a supported image",
      });
      return;
    }

    const credentials = [
      process.env.CLOUDINARY_CLOUD_NAME,
      process.env.CLOUDINARY_API_KEY,
      process.env.CLOUDINARY_API_SECRET,
    ];

    const hasCloudinaryCredentials = credentials.every(Boolean);
    const hasPartialCloudinaryCredentials =
      credentials.some(Boolean) && !hasCloudinaryCredentials;

    if (hasPartialCloudinaryCredentials) {
      throw new Error("Cloudinary configuration is incomplete");
    }

    let logoUrl: string;

    if (hasCloudinaryCredentials) {
      logoUrl = await uploadToCloudinary(
        req.file.buffer,
        req.user!.organizationId,
      );
    } else {
      if (process.env.NODE_ENV === "production") {
        throw new Error("Cloudinary must be configured in production");
      }

      logoUrl = await saveLocally(req.file.buffer, extension);
    }

    const organization = await prisma.organization.update({
      where: {
        id: req.user!.organizationId,
      },
      data: {
        logoUrl,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        updatedAt: true,
      },
    });

    res.status(201).json({
      message: "Organization logo uploaded successfully",
      data: organization,
    });
  } catch (error) {
    next(error);
  }
};
