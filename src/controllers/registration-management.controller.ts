
import type { Request, Response, NextFunction } from "express";

import {
  getOrganizationRegistrations,
  exportOrganizationRegistrations,
  cancelOrganizationRegistration,
  RegistrationNotFoundError,
  RegistrationAlreadyCancelledError,
  type RegistrationListFilters,
} from "../services/registration-management.service";

function getQueryString(value: unknown): string | undefined {
  return typeof value === "string" ? value.trim() : undefined;
}

function parseDate(value: string | undefined): Date | undefined | null {
  if (!value) return undefined;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return date;
}

function getFilters(req: Request):
  | { filters: RegistrationListFilters }
  | { error: string } {
  const pageValue = getQueryString(req.query.page);
  const limitValue = getQueryString(req.query.limit);
  const eventId = getQueryString(req.query.eventId);
  const categoryId = getQueryString(req.query.categoryId);
  const statusValue = getQueryString(req.query.status);
  const search = getQueryString(req.query.search);
  const fromValue = getQueryString(req.query.fromDate);
  const toValue = getQueryString(req.query.toDate);

  const page = pageValue === undefined ? 1 : Number(pageValue);
  const limit = limitValue === undefined ? 20 : Number(limitValue);

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    return { error: "Page must be positive and limit must be between 1 and 100" };
  }

  if (statusValue && !["CONFIRMED", "CANCELLED"].includes(statusValue)) {
    return { error: "Invalid registration status" };
  }

  if (search && search.length > 100) {
    return { error: "Search cannot exceed 100 characters" };
  }

  const fromDate = parseDate(fromValue);
  const toDate = parseDate(toValue);

  if (fromDate === null || toDate === null) {
    return { error: "Invalid registration date. Use YYYY-MM-DD." };
  }

  if (fromDate && toDate && fromDate > toDate) {
    return { error: "Start date cannot be after end date" };
  }

  const toDateExclusive = toDate
    ? new Date(toDate.getTime() + 24 * 60 * 60 * 1000)
    : undefined;

  return {
    filters: {
      page,
      limit,
      ...(eventId ? { eventId } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(statusValue
        ? { status: statusValue as "CONFIRMED" | "CANCELLED" }
        : {}),
      ...(search ? { search } : {}),
      ...(fromDate ? { fromDate } : {}),
      ...(toDateExclusive ? { toDateExclusive } : {}),
    },
  };
}

export const getRegistrationsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsed = getFilters(req);

    if ("error" in parsed) {
      res.status(400).json({ message: parsed.error });
      return;
    }

    const result = await getOrganizationRegistrations(
      req.user!.organizationId,
      parsed.filters,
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

function csvValue(value: unknown): string {
  let text: string;

  if (value === null || value === undefined) {
    text = "";
  } else if (typeof value === "object") {
    text = JSON.stringify(value);
  } else {
    text = String(value);
  }

  // Prevent spreadsheet formula injection.
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

export const exportRegistrationsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsed = getFilters(req);

    if ("error" in parsed) {
      res.status(400).json({ message: parsed.error });
      return;
    }

    const registrations = await exportOrganizationRegistrations(
      req.user!.organizationId,
      parsed.filters,
    );

    const headers = [
      "Registration ID",
      "Participant Name",
      "Email",
      "Phone",
      "Event",
      "Ticket Category",
      "Status",
      "Registered At",
      "Custom Form Answers",
    ];

    const rows = registrations.map((registration) => {
      const answers = [...registration.answers]
        .sort((a, b) => a.field.position - b.field.position)
        .map((answer) => {
          return `${answer.field.label}: ${
            typeof answer.value === "string"
              ? answer.value
              : JSON.stringify(answer.value)
          }`;
        })
        .join(" | ");

      return [
        registration.id,
        registration.fullName,
        registration.email,
        registration.phone,
        registration.event.title,
        registration.ticketCategory.name,
        registration.status,
        registration.registeredAt.toISOString(),
        answers,
      ];
    });

    const csv = [
      headers,
      ...rows,
    ]
      .map((row) => row.map(csvValue).join(","))
      .join("\r\n");

    const filename = `registrations-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`,
    );

    res.status(200).send(`\uFEFF${csv}`);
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
      res.status(404).json({ message: error.message });
      return;
    }

    if (error instanceof RegistrationAlreadyCancelledError) {
      res.status(409).json({ message: error.message });
      return;
    }

    next(error);
  }
};
