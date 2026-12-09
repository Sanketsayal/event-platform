import type { Request, Response, NextFunction } from "express";

export const errorMiddleware = (
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  console.error(error);

  const badRequestMessages = [
    "Password cannot exceed 72 bytes",
    "Organization name must contain letters or numbers",
  ];

  const conflictMessages = [
    "Email is already registered",
    "Email or organization slug is already in use",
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