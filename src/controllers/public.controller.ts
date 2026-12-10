
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import {
  getPublishedEventBySlug,
  getPublicRegistrationDetailsBySlug,
} from "../services/public-event.service";

export const getPublicEventController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const slug = req.params.slug;

    if (typeof slug !== "string" || !slug.trim()) {
      res.status(400).json({
        message: "Invalid event slug",
      });
      return;
    }

    const event = await getPublishedEventBySlug(slug);

    if (!event) {
      res.status(404).json({
        message: "Published event not found",
      });
      return;
    }

    res.status(200).json({
      message: "Public event retrieved successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

export const getPublicRegistrationDetailsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const slug = req.params.slug;

    if (typeof slug !== "string" || !slug.trim()) {
      res.status(400).json({
        message: "Invalid event slug",
      });
      return;
    }

    const event = await getPublicRegistrationDetailsBySlug(slug);

    if (!event) {
      res.status(404).json({
        message: "Published event not found",
      });
      return;
    }

    res.status(200).json({
      message: "Public registration details retrieved successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};
