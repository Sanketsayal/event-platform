
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type { Request, Response, NextFunction } from "express";
import { v2 as cloudinary } from "cloudinary";

import { getOrganizationEventById } from "../services/event.service";

const detectImageExtension = (buffer: Buffer): string | null => {
  // JPEG
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return ".jpg";
  }

  // PNG
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    )
  ) {
    return ".png";
  }

  // WebP
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return ".webp";
  }

  // GIF
  if (
    buffer.length >= 6 &&
    (
      buffer.toString("ascii", 0, 6) === "GIF87a" ||
      buffer.toString("ascii", 0, 6) === "GIF89a"
    )
  ) {
    return ".gif";
  }

  return null;
};

const uploadToCloudinary = async (
  buffer: Buffer,
): Promise<string> => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary credentials are not configured");
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "event-platform/landing-pages",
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

  await mkdir(uploadDirectory, {
    recursive: true,
  });

  const filename = `${randomUUID()}${extension}`;
  const filePath = path.join(uploadDirectory, filename);

  await writeFile(filePath, buffer, {
    flag: "wx",
  });

  return `/uploads/${filename}`;
};

export const uploadLandingPageImageController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const eventId = req.params.eventId;

    if (typeof eventId !== "string" || !eventId.trim()) {
      res.status(400).json({
        message: "Invalid event ID",
      });
      return;
    }

    const event = await getOrganizationEventById(
      req.user!.organizationId,
      eventId,
    );

    if (!event) {
      res.status(404).json({
        message: "Event not found",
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

    const hasCloudinaryCredentials = Boolean(
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
    );

    const hasPartialCloudinaryCredentials = Boolean(
      process.env.CLOUDINARY_CLOUD_NAME ||
      process.env.CLOUDINARY_API_KEY ||
      process.env.CLOUDINARY_API_SECRET,
    );

    if (
      hasPartialCloudinaryCredentials &&
      !hasCloudinaryCredentials
    ) {
      throw new Error("Cloudinary configuration is incomplete");
    }

    let imageUrl: string;

    if (hasCloudinaryCredentials) {
      imageUrl = await uploadToCloudinary(req.file.buffer);
    } else {
      if (process.env.NODE_ENV === "production") {
        throw new Error(
          "Cloudinary must be configured in production",
        );
      }

      imageUrl = await saveLocally(req.file.buffer, extension);
    }

    res.status(201).json({
      message: "Landing page image uploaded successfully",
      data: {
        imageUrl,
      },
    });
  } catch (error) {
    next(error);
  }
};