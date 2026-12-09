import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

interface JwtPayload {
  organizationId: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
}

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.cookies?.event_platform_token;

    if (!token) {
      res.status(401).json({
        message: "Authentication required",
      });
      return;
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured");
    }

    const decoded = jwt.verify(token, jwtSecret);

    if (
      typeof decoded === "string" ||
      !decoded.sub ||
      typeof decoded.sub !== "string" ||
      !decoded.organizationId ||
      typeof decoded.organizationId !== "string" ||
      !["OWNER", "ADMIN", "MEMBER"].includes(
        decoded.role as string
      )
    ) {
      res.status(401).json({
        message: "Invalid authentication token",
      });
      return;
    }

    req.user = {
      id: decoded.sub,
      organizationId: decoded.organizationId as string,
      role: decoded.role as JwtPayload["role"],
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError ||
        error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        message: "Invalid or expired authentication token",
      });
      return;
    }

    next(error);
  }
};