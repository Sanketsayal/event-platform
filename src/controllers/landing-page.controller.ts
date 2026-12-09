
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  getLandingPage,
  saveLandingPage,
} from "../services/landing-page.service";

import {
  updateLandingPageSchema,
} from "../validators/landing-page.validator";

export const getLandingPageController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const eventId = req.params.eventId;

    if (typeof eventId !== "string" || !eventId.trim()) {
      res.status(400).json({
        message: "Invalid event ID",
      });
      return;
    }

    const result = await getLandingPage(
      req.user!.organizationId,
      eventId
    );

    if (!result) {
      res.status(404).json({
        message: "Event not found",
      });
      return;
    }

    res.status(200).json({
      message: "Landing page retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const saveLandingPageController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const eventId = req.params.eventId;

    if (typeof eventId !== "string" || !eventId.trim()) {
      res.status(400).json({
        message: "Invalid event ID",
      });
      return;
    }

    const validation = updateLandingPageSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
      return;
    }

    const result = await saveLandingPage(
      req.user!.organizationId,
      eventId,
      validation.data
    );

    if (!result) {
      res.status(404).json({
        message: "Event not found",
      });
      return;
    }

    res.status(200).json({
      message: "Landing page saved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
