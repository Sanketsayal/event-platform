
import type { Request, Response, NextFunction } from "express";

import { createEventSchema } from "../validators/event.validator";
import { createEvent } from "../services/event.service";

export const createEventController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = createEventSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
      return;
    }

    const organizationId = req.user!.organizationId;

    const event = await createEvent(
      organizationId,
      validation.data
    );

    res.status(201).json({
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};
