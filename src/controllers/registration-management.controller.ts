
import type { Request, Response, NextFunction } from "express";

import {
  getOrganizationRegistrations,
  cancelOrganizationRegistration,
  RegistrationNotFoundError,
  RegistrationAlreadyCancelledError,
} from "../services/registration-management.service";

function getQueryString(value: unknown): string | undefined {
  return typeof value === "string" ? value.trim() : undefined;
}

export const getRegistrationsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const pageValue = getQueryString(req.query.page);
    const limitValue = getQueryString(req.query.limit);
    const eventId = getQueryString(req.query.eventId);
    const statusValue = getQueryString(req.query.status);
    const search = getQueryString(req.query.search);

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
        message: "Page must be positive and limit must be between 1 and 100",
      });
      return;
    }

    if (statusValue && !["CONFIRMED", "CANCELLED"].includes(statusValue)) {
      res.status(400).json({
        message: "Invalid registration status",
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
        ...(eventId ? { eventId } : {}),
        ...(statusValue
          ? { status: statusValue as "CONFIRMED" | "CANCELLED" }
          : {}),
        ...(search ? { search } : {}),
      },
    );

    res.status(200).json({
      message: "Registrations retrieved successfully",
      data: result.registrations,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelRegistrationController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const registrationId = req.params.registrationId;

    if (
      typeof registrationId !== "string" ||
      !registrationId.trim()
    ) {
      res.status(400).json({
        message: "Invalid registration ID",
      });
      return;
    }

    const registration = await cancelOrganizationRegistration(
      req.user!.organizationId,
      registrationId,
    );

    res.status(200).json({
      message: "Registration cancelled successfully",
      data: registration,
    });
  } catch (error) {
    if (error instanceof RegistrationNotFoundError) {
      res.status(404).json({
        message: error.message,
      });
      return;
    }

    if (error instanceof RegistrationAlreadyCancelledError) {
      res.status(409).json({
        message: error.message,
      });
      return;
    }

    next(error);
  }
};
