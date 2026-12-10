
import type { Request, Response, NextFunction } from "express";

import {
  createTicketCategorySchema,
  updateTicketCategorySchema,
} from "../validators/ticket-category.validator";

import {
  getOrganizationTicketCategories,
  createOrganizationTicketCategory,
  updateOrganizationTicketCategory,
  deleteOrganizationTicketCategory,
  TicketCategoryCapacityError,
  TicketCategoryInUseError,
} from "../services/ticket-category.service";

function getRouteParam(value: unknown): string | null {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : null;
}

export const getTicketCategoriesController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const eventId = getRouteParam(req.params.eventId);

    if (!eventId) {
      res.status(400).json({ message: "Invalid event ID" });
      return;
    }

    const categories = await getOrganizationTicketCategories(
      req.user!.organizationId,
      eventId,
    );

    if (!categories) {
      res.status(404).json({ message: "Event not found" });
      return;
    }

    res.status(200).json({
      message: "Ticket categories retrieved successfully",
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

export const createTicketCategoryController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const eventId = getRouteParam(req.params.eventId);

    if (!eventId) {
      res.status(400).json({ message: "Invalid event ID" });
      return;
    }

    const validation = createTicketCategorySchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
      return;
    }

    const category = await createOrganizationTicketCategory(
      req.user!.organizationId,
      eventId,
      validation.data,
    );

    if (!category) {
      res.status(404).json({ message: "Event not found" });
      return;
    }

    res.status(201).json({
      message: "Ticket category created successfully",
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

export const updateTicketCategoryController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const eventId = getRouteParam(req.params.eventId);
    const categoryId = getRouteParam(req.params.categoryId);

    if (!eventId || !categoryId) {
      res.status(400).json({ message: "Invalid event or category ID" });
      return;
    }

    const validation = updateTicketCategorySchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
      return;
    }

    const category = await updateOrganizationTicketCategory(
      req.user!.organizationId,
      eventId,
      categoryId,
      validation.data,
    );

    if (!category) {
      res.status(404).json({ message: "Ticket category not found" });
      return;
    }

    res.status(200).json({
      message: "Ticket category updated successfully",
      data: category,
    });
  } catch (error) {
    if (error instanceof TicketCategoryCapacityError) {
      res.status(409).json({ message: error.message });
      return;
    }

    next(error);
  }
};

export const deleteTicketCategoryController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const eventId = getRouteParam(req.params.eventId);
    const categoryId = getRouteParam(req.params.categoryId);

    if (!eventId || !categoryId) {
      res.status(400).json({ message: "Invalid event or category ID" });
      return;
    }

    const deleted = await deleteOrganizationTicketCategory(
      req.user!.organizationId,
      eventId,
      categoryId,
    );

    if (!deleted) {
      res.status(404).json({ message: "Ticket category not found" });
      return;
    }

    res.status(200).json({
      message: "Ticket category deleted successfully",
    });
  } catch (error) {
    if (error instanceof TicketCategoryInUseError) {
      res.status(409).json({ message: error.message });
      return;
    }

    next(error);
  }
};
