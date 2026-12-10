
import type { Request, Response, NextFunction } from "express";

import {
  getOrganizationRegistrations,
} from "../services/registration.service";

function getQueryString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : undefined;
}

export const getRegistrationsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const pageValue = getQueryString(req.query.page);
    const limitValue = getQueryString(req.query.limit);

    const page = pageValue === undefined ? 1 : Number(pageValue);
    const limit = limitValue === undefined ? 20 : Number(limitValue);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      res.status(400).json({
        message: "Page must be at least 1 and limit must be between 1 and 100",
      });
      return;
    }

    const eventId = getQueryString(req.query.eventId);
    const status = getQueryString(req.query.status);
    const search = getQueryString(req.query.search);

    if (
      status !== undefined &&
      status !== "CONFIRMED" &&
      status !== "CANCELLED"
    ) {
      res.status(400).json({
        message: "Status must be CONFIRMED or CANCELLED",
      });
      return;
    }

    if (search && search.length > 100) {
      res.status(400).json({
        message: "Search cannot exceed 100 characters",
      });
      return;
    }

    const result = await getOrganizationRegistrations(
      req.user!.organizationId,
      {
        page,
        limit,
        eventId,
        status,
        search,
      },
    );

    if (!result) {
      res.status(404).json({
        message: "Event not found",
      });
      return;
    }

    res.status(200).json({
      message: "Registrations retrieved successfully",
      data: result.registrations,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};
