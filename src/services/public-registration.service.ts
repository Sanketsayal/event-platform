
import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/database";
import type { SubmitPublicRegistrationInput } from "../validators/public-registration.validator";

export class PublicRegistrationNotFoundError extends Error {
  constructor() {
    super("Published event or ticket category not found");
    this.name = "PublicRegistrationNotFoundError";
  }
}

export class TicketCategoryFullError extends Error {
  constructor() {
    super("This ticket category is full");
    this.name = "TicketCategoryFullError";
  }
}

export class EventRegistrationFullError extends Error {
  constructor() {
    super("This event has reached its registration limit");
    this.name = "EventRegistrationFullError";
  }
}

export class RegistrationNotOpenError extends Error {
  constructor() {
    super("Registration has not opened yet");
    this.name = "RegistrationNotOpenError";
  }
}

export class RegistrationClosedError extends Error {
  constructor() {
    super("Registration is closed");
    this.name = "RegistrationClosedError";
  }
}

export class InvalidRegistrationAnswersError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidRegistrationAnswersError";
  }
}

const isBlank = (value: unknown) => {
  return (
    value === undefined ||
    value === null ||
    value === "" ||
    (Array.isArray(value) && value.length === 0)
  );
};

const zEmailIsValid = (value: string) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
};

const validateAnswer = (
  type: string,
  value: unknown,
  options: unknown,
  fieldLabel: string,
) => {
  const invalid = (): never => {
    throw new InvalidRegistrationAnswersError(
      `Invalid answer for "${fieldLabel}"`,
    );
  };

  if (type === "TEXT" || type === "TEXTAREA" || type === "PHONE") {
    if (
      typeof value !== "string" ||
      value.trim().length === 0 ||
      value.length > 2000
    ) {
      invalid();
    }

    return;
  }

  if (type === "EMAIL") {
    if (typeof value !== "string" || !zEmailIsValid(value)) {
      invalid();
    }

    return;
  }

  if (type === "NUMBER") {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      invalid();
    }

    return;
  }

  if (type === "DATE") {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      invalid();
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      invalid();
    }

    return;
  }

  const allowedOptions =
    Array.isArray(options) &&
    options.every((option) => typeof option === "string")
      ? (options as string[])
      : [];

  if (type === "SELECT" || type === "RADIO") {
    if (typeof value !== "string" || !allowedOptions.includes(value)) {
      invalid();
    }

    return;
  }

  if (type === "CHECKBOX") {
    if (
      !Array.isArray(value) ||
      value.some(
        (item) => typeof item !== "string" || !allowedOptions.includes(item),
      ) ||
      new Set(value).size !== value.length
    ) {
      invalid();
    }

    return;
  }

  invalid();
};

export const submitPublicRegistration = async (
  slug: string,
  data: SubmitPublicRegistrationInput,
) => {
  return prisma.$transaction(async (tx) => {
    // Lock the event first. This serializes registrations across all
    // ticket categories belonging to this event.
    const lockedEvents = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "Event"
      WHERE "slug" = ${slug}
        AND "status" = 'PUBLISHED'
      FOR UPDATE
    `;

    if (lockedEvents.length === 0) {
      throw new PublicRegistrationNotFoundError();
    }

    // Lock the selected category as well, protecting its own capacity.
    const lockedCategories = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "TicketCategory"
      WHERE "id" = ${data.ticketCategoryId}
        AND "eventId" = ${lockedEvents[0].id}
      FOR UPDATE
    `;

    if (lockedCategories.length === 0) {
      throw new PublicRegistrationNotFoundError();
    }

    // Verify the event and public landing page.
    const event = await tx.event.findFirst({
      where: {
        id: lockedEvents[0].id,
        slug,
        status: "PUBLISHED",
        landingPage: {
          is: {
            isPublished: true,
          },
        },
        ticketCategories: {
          some: {
            id: data.ticketCategoryId,
          },
        },
      },
      select: {
        id: true,
        maxRegistrations: true,
        registrationOpensAt: true,
        registrationClosesAt: true,
        registrationsEnabled: true,
        registrationForm: {
          select: {
            fields: {
              orderBy: {
                position: "asc",
              },
              select: {
                id: true,
                label: true,
                type: true,
                required: true,
                options: true,
              },
            },
          },
        },
      },
    });

    if (!event) {
      throw new PublicRegistrationNotFoundError();
    }

    // Manual organizer control takes precedence over scheduled settings.
    if (!event.registrationsEnabled) {
      throw new RegistrationClosedError();
    }

    const now = new Date();

    if (event.registrationOpensAt && now < event.registrationOpensAt) {
      throw new RegistrationNotOpenError();
    }

    if (event.registrationClosesAt && now >= event.registrationClosesAt) {
      throw new RegistrationClosedError();
    }

    const eventRegistered = await tx.registration.count({
      where: {
        eventId: event.id,
        status: "CONFIRMED",
      },
    });

    if (
      event.maxRegistrations !== null &&
      eventRegistered >= event.maxRegistrations
    ) {
      throw new EventRegistrationFullError();
    }

    const fields = event.registrationForm?.fields ?? [];

    if (fields.length === 0) {
      throw new InvalidRegistrationAnswersError(
        "Registration form is not configured",
      );
    }

    const fieldIds = new Set(fields.map((field) => field.id));

    // Reject answers for fields that do not belong to this form.
    for (const fieldId of Object.keys(data.answers)) {
      if (!fieldIds.has(fieldId)) {
        throw new InvalidRegistrationAnswersError(
          "One or more submitted fields are invalid",
        );
      }
    }

    // Validate required fields and answer types.
    for (const field of fields) {
      const value = data.answers[field.id];

      if (isBlank(value)) {
        if (field.required) {
          throw new InvalidRegistrationAnswersError(
            `"${field.label}" is required`,
          );
        }

        continue;
      }

      validateAnswer(field.type, value, field.options, field.label);
    }

    const category = await tx.ticketCategory.findUnique({
      where: {
        id: data.ticketCategoryId,
      },
      select: {
        id: true,
        capacity: true,
      },
    });

    if (!category) {
      throw new PublicRegistrationNotFoundError();
    }

    const categoryRegistered = await tx.registration.count({
      where: {
        ticketCategoryId: category.id,
        status: "CONFIRMED",
      },
    });

    if (categoryRegistered >= category.capacity) {
      throw new TicketCategoryFullError();
    }

    // Create the registration and answers atomically.
    const registration = await tx.registration.create({
      data: {
        eventId: event.id,
        ticketCategoryId: category.id,
        fullName: data.fullName,
        email: data.email.toLowerCase(),
        phone: data.phone || null,
        answers: {
          create: fields
            .filter((field) => !isBlank(data.answers[field.id]))
            .map((field) => ({
              fieldId: field.id,
              value: data.answers[field.id] as Prisma.InputJsonValue,
            })),
        },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        status: true,
        registeredAt: true,
        ticketCategory: {
          select: {
            name: true,
          },
        },
        event: {
          select: {
            title: true,
            slug: true,
          },
        },
      },
    });

    return registration;
  });
};
