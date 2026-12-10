
import type { Request, Response, NextFunction } from "express";

import {
  getDashboardOverview,
  getOrganizationEvents,
  getRecentRegistrations,
  getDashboardAnalytics,
} from "../services/dashboard.service";

export const getOverview = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const organizationId = req.user!.organizationId;

    const overview = await getDashboardOverview(organizationId);

    res.status(200).json({
      message: "Dashboard overview retrieved successfully",
      data: overview,
    });
  } catch (error) {
    next(error);
  }
};

export const getEvents = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const organizationId = req.user!.organizationId;

    const events = await getOrganizationEvents(organizationId);

    res.status(200).json({
      message: "Organization events retrieved successfully",
      data: events,
    });
  } catch (error) {
    next(error);
  }
};

export const getRecentRegistrationsController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const organizationId = req.user!.organizationId;

    const registrations = await getRecentRegistrations(organizationId);

    res.status(200).json({
      message: "Recent registrations retrieved successfully",
      data: registrations,
    });
  } catch (error) {
    next(error);
  }
};

export const getAnalytics = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const organizationId = req.user!.organizationId;

    const analytics = await getDashboardAnalytics(organizationId);

    res.status(200).json({
      message: "Dashboard analytics retrieved successfully",
      data: analytics,
    });
  } catch (error) {
    next(error);
  }
};
