
import type { Request, Response, NextFunction } from "express";

import { saveRegistrationFormSchema } from "../validators/registration-form.validator";

import {
  getOrganizationRegistrationForm,
  saveOrganizationRegistrationForm,
  RegistrationFormLockedError,
} from "../services/registration-form.service";

export const getRegistrationFormController = async (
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

    const form = await getOrganizationRegistrationForm(
      req.user!.organizationId,
      eventId
    );

    if (!form) {
      res.status(404).json({
        message: "Event not found",
      });
      return;
    }

    res.status(200).json({
      message: "Registration form retrieved successfully",
      data: form,
    });
  } catch (error) {
    next(error);
  }
};

export const saveRegistrationFormController = async (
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

    const validation = saveRegistrationFormSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
      return;
    }

    const form = await saveOrganizationRegistrationForm(
      req.user!.organizationId,
      eventId,
      validation.data
    );

    if (!form) {
      res.status(404).json({
        message: "Event not found",
      });
      return;
    }

    res.status(200).json({
      message: "Registration form saved successfully",
      data: form,
    });
  } catch (error) {
    if (error instanceof RegistrationFormLockedError) {
      res.status(409).json({
        message: error.message,
      });
      return;
    }

    next(error);
  }
};
