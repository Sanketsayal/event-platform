import type { Request, Response, NextFunction } from "express";

import { createEventSchema, updateEventSchema } from "../validators/event.validator";

import {
  createEvent,
  getOrganizationEvents,
  getOrganizationEventById,
  updateOrganizationEvent,
  deleteOrganizationEvent,
} from "../services/event.service";

const allowedStatuses = [
  "DRAFT",
  "PUBLISHED",
  "CANCELLED",
  "COMPLETED",
] as const;

export const createEventController = async (
  req: Request,
  res: Response,
  next: NextFunction,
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

    const event = await createEvent(organizationId, validation.data);

    res.status(201).json({
      message: "Event created successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events
export const getEventsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);
    const status = req.query.status;

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      res.status(400).json({
        message: "Invalid pagination parameters",
      });
      return;
    }

    if (
      status !== undefined &&
      (typeof status !== "string" ||
        !allowedStatuses.includes(status as (typeof allowedStatuses)[number]))
    ) {
      res.status(400).json({
        message: "Invalid event status",
      });
      return;
    }

    const events = await getOrganizationEvents(
      req.user!.organizationId,
      page,
      limit,
      status as (typeof allowedStatuses)[number] | undefined,
    );

    res.status(200).json({
      message: "Events retrieved successfully",
      data: events,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/:eventId
export const getEventByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const eventId = req.params.eventId;

    if (typeof eventId !== "string" || !eventId.trim()) {
      res.status(400).json({
        message: "Invalid event ID",
      });
      return;
    }

    const event = await getOrganizationEventById(
      req.user!.organizationId,
      eventId,
    );

    if (!event) {
      res.status(404).json({
        message: "Event not found",
      });
      return;
    }

    res.status(200).json({
      message: "Event retrieved successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

export const updateEventController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const eventId = req.params.eventId;

    if (typeof eventId !== "string" || !eventId.trim()) {
      res.status(400).json({
        message: "Invalid event ID",
      });
      return;
    }

    const validation = updateEventSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
      return;
    }

    const event = await updateOrganizationEvent(
      req.user!.organizationId,
      eventId,
      validation.data,
    );

    if (!event) {
      res.status(404).json({
        message: "Event not found",
      });
      return;
    }

    res.status(200).json({
      message: "Event updated successfully",
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteEventController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const eventId = req.params.eventId;

    if (typeof eventId !== "string" || !eventId.trim()) {
      res.status(400).json({
        message: "Invalid event ID",
      });
      return;
    }

    const deleted = await deleteOrganizationEvent(
      req.user!.organizationId,
      eventId,
    );

    if (!deleted) {
      res.status(404).json({
        message: "Event not found",
      });
      return;
    }

    res.status(200).json({
      message: "Event deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
