
import type { Request, Response, NextFunction } from "express";

export const requireOrganizationAdmin = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.user || !["OWNER", "ADMIN"].includes(req.user.role)) {
    res.status(403).json({
      message: "You do not have permission to update organization settings",
    });
    return;
  }

  next();
};
