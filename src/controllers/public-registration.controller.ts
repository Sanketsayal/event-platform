
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { Prisma } from "../generated/prisma/client";

import {
  submitPublicRegistrationSchema,
} from "../validators/public-registration.validator";

import {
  submitPublicRegistration,
  PublicRegistrationNotFoundError,
  TicketCategoryFullError,
  InvalidRegistrationAnswersError,
} from "../services/public-registration.service";

import {
  sendRegistrationConfirmationEmail,
} from "../services/email.service";

export const submitPublicRegistrationController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const slug = req.params.slug;

    if (typeof slug !== "string" || !slug.trim()) {
      res.status(400).json({
        message: "Invalid event slug",
      });
      return;
    }

    const validation = submitPublicRegistrationSchema.safeParse(
      req.body,
    );

    if (!validation.success) {
      res.status(400).json({
        message: "Invalid registration data",
        errors: validation.error.issues,
      });
      return;
    }

    // The database transaction completes before email delivery begins.
    const registration = await submitPublicRegistration(
      slug,
      validation.data,
    );

    const emailSent = await sendRegistrationConfirmationEmail(
      registration,
    );

    res.status(201).json({
      message: emailSent
        ? "Registration completed successfully. Confirmation email sent."
        : "Registration completed successfully, but confirmation email could not be sent.",
      emailSent,
      data: registration,
    });
  } catch (error) {
    if (error instanceof PublicRegistrationNotFoundError) {
      res.status(404).json({
        message: error.message,
      });
      return;
    }

    if (error instanceof TicketCategoryFullError) {
      res.status(409).json({
        message: error.message,
      });
      return;
    }

    if (error instanceof InvalidRegistrationAnswersError) {
      res.status(400).json({
        message: error.message,
      });
      return;
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      res.status(409).json({
        message: "This email is already registered for this event",
      });
      return;
    }

    next(error);
  }
};
