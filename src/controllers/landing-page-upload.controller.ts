
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type { Request, Response, NextFunction } from "express";

import { getOrganizationEventById } from "../services/event.service";

const detectImageExtension = (
  buffer: Buffer,
): string | null => {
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

    const uploadDirectory = path.resolve(
      process.cwd(),
      "uploads",
    );

    await mkdir(uploadDirectory, {
      recursive: true,
    });

    const filename = `${randomUUID()}${extension}`;
    const filePath = path.join(uploadDirectory, filename);

    await writeFile(filePath, req.file.buffer, {
      flag: "wx",
    });

    res.status(201).json({
      message: "Landing page image uploaded successfully",
      data: {
        imageUrl: `/uploads/${filename}`,
      },
    });
  } catch (error) {
    next(error);
  }
};
