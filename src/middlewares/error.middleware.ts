import type { Request, Response, NextFunction } from "express";

export const errorMiddleware = (
  error: Error & { code?: string },
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  console.error(error);

  // Handle Multer upload errors.
  if (error.name === "MulterError") {
    if (error.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({
        message: "Image size must not exceed 5 MB",
      });
      return;
    }

    res.status(400).json({
      message: "Invalid image upload",
    });
    return;
  }

  if (
    [
      "Only JPG, PNG, WebP, and GIF images are allowed",
      "Only JPG, PNG, and WebP images are allowed",
    ].includes(error.message)
  ) {
    res.status(400).json({
      message: error.message,
    });
    return;
  }

  const badRequestMessages = [
    "Password cannot exceed 72 bytes",
    "Organization name must contain letters or numbers",
    "End date must be after start date",
    "Venue is required for in-person events",
    "Registration closing time must be after opening time",
  ];

  const conflictMessages = [
    "Email is already registered",
    "Email or organization slug is already in use",
    "Cannot delete an event that has registrations",
    "Maximum registrations cannot be lower than confirmed registrations",
    "This ticket category is full",
    "This event has reached its registration limit",
    "Registration has not opened yet",
    "Registration is closed",
  ];

  if (badRequestMessages.includes(error.message)) {
    res.status(400).json({
      message: error.message,
    });
    return;
  }

  if (conflictMessages.includes(error.message)) {
    res.status(409).json({
      message: error.message,
    });
    return;
  }

  if (
    error.message.startsWith("Invalid answer for") ||
    error.message.startsWith('"') ||
    error.message === "Registration form is not configured" ||
    error.message === "One or more submitted fields are invalid"
  ) {
    res.status(400).json({
      message: error.message,
    });
    return;
  }

  if (error.message === "Invalid email or password") {
    res.status(401).json({
      message: error.message,
    });
    return;
  }

  res.status(500).json({
    message: "Internal server error",
  });
};
