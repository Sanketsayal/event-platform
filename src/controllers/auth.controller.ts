
import type { Request, Response, NextFunction } from "express";
import { registerSchema } from "../validators/auth.validator";
import { registerOrganization } from "../services/auth.service";

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Validate incoming request data
    const validation = registerSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
      return;
    }

    // Register organization and owner
    const organization = await registerOrganization(validation.data);

    res.status(201).json({
      message: "Organization registered successfully",
      organization,
    });
  } catch (error) {
    next(error);
  }
};
