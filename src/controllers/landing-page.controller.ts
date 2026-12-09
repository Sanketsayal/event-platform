
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  getLandingPage,
  saveLandingPage,
  publishLandingPage,
  unpublishLandingPage,
} from "../services/landing-page.service";

import {
  updateLandingPageSchema,
} from "../validators/landing-page.validator";

// Retrieve landing page configuration
export const getLandingPageController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const eventId = req.params.eventId;

    if (typeof eventId !== "string" || !eventId.trim()) {
      res.status(400).json({ message: "Invalid event ID" });
      return;
    }

    const result = await getLandingPage(
      req.user!.organizationId,
      eventId
    );

    if (!result) {
      res.status(404).json({ message: "Event not found" });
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

// Save landing page configuration
export const saveLandingPageController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const eventId = req.params.eventId;

    if (typeof eventId !== "string" || !eventId.trim()) {
      res.status(400).json({ message: "Invalid event ID" });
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
      res.status(404).json({ message: "Event not found" });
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

// Publish landing page
export const publishLandingPageController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const eventId = req.params.eventId;

    if (typeof eventId !== "string" || !eventId.trim()) {
      res.status(400).json({ message: "Invalid event ID" });
      return;
    }

    const result = await publishLandingPage(
      req.user!.organizationId,
      eventId
    );

    if (result.error === "EVENT_NOT_FOUND") {
      res.status(404).json({ message: "Event not found" });
      return;
    }

    if (result.error === "LANDING_PAGE_NOT_FOUND") {
      res.status(400).json({
        message: "Save the landing page before publishing",
      });
      return;
    }

    res.status(200).json({
      message: "Event published successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Unpublish landing page
export const unpublishLandingPageController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const eventId = req.params.eventId;

    if (typeof eventId !== "string" || !eventId.trim()) {
      res.status(400).json({ message: "Invalid event ID" });
      return;
    }

    const result = await unpublishLandingPage(
      req.user!.organizationId,
      eventId
    );

    if (result.error === "EVENT_NOT_FOUND") {
      res.status(404).json({ message: "Event not found" });
      return;
    }

    if (result.error === "LANDING_PAGE_NOT_FOUND") {
      res.status(404).json({ message: "Landing page not found" });
      return;
    }

    res.status(200).json({
      message: "Event unpublished successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
