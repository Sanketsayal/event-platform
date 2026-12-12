
import type { Request, Response, NextFunction } from "express";

import {
  getOrganizationSettings,
  updateOrganizationSettings,
} from "../services/organization.service";

import {
  updateOrganizationSchema,
} from "../validators/organization.validator";

export const getOrganizationSettingsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const settings = await getOrganizationSettings(
      req.user!.id,
      req.user!.organizationId,
    );

    if (!settings) {
      res.status(404).json({
        message: "Organization settings not found",
      });
      return;
    }

    res.status(200).json({
      message: "Organization settings retrieved successfully",
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrganizationSettingsController = async (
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

    const validation = updateOrganizationSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
      return;
    }

    const organization = await updateOrganizationSettings(
      req.user!.organizationId,
      validation.data,
    );

    res.status(200).json({
      message: "Organization settings updated successfully",
      data: organization,
    });
  } catch (error) {
    next(error);
  }
};
