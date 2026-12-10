
import { prisma } from "../config/database";
import type { SaveRegistrationFormInput } from "../validators/registration-form.validator";

export class RegistrationFormLockedError extends Error {
  constructor() {
    super(
      "The registration form cannot be changed after registrations have been submitted"
    );
    this.name = "RegistrationFormLockedError";
  }
}

const formSelection = {
  id: true,
  eventId: true,
  title: true,
  createdAt: true,
  updatedAt: true,
  fields: {
    select: {
      id: true,
      label: true,
      type: true,
      required: true,
      options: true,
      position: true,
    },
    orderBy: {
      position: "asc" as const,
    },
  },
};

export const getOrganizationRegistrationForm = async (
  organizationId: string,
  eventId: string
) => {
  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      organizationId,
    },
    select: {
      id: true,
    },
  });

  if (!event) {
    return null;
  }

  // Create an empty default form when this event does not have one.
  return prisma.registrationForm.upsert({
    where: {
      eventId,
    },
    create: {
      eventId,
      title: "Registration Form",
    },
    update: {},
    select: formSelection,
  });
};

export const saveOrganizationRegistrationForm = async (
  organizationId: string,
  eventId: string,
  data: SaveRegistrationFormInput
) => {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findFirst({
      where: {
        id: eventId,
        organizationId,
      },
      select: {
        id: true,
      },
    });

    if (!event) {
      return null;
    }

    const registrationCount = await tx.registration.count({
      where: {
        eventId,
      },
    });

    if (registrationCount > 0) {
      throw new RegistrationFormLockedError();
    }

    const form = await tx.registrationForm.upsert({
      where: {
        eventId,
      },
      create: {
        eventId,
        title: data.title,
      },
      update: {
        title: data.title,
      },
      select: {
        id: true,
      },
    });

    // Replace the existing field configuration.
    await tx.formField.deleteMany({
      where: {
        formId: form.id,
      },
    });

    if (data.fields.length > 0) {
      await tx.formField.createMany({
        data: data.fields.map((field, index) => ({
          formId: form.id,
          label: field.label,
          type: field.type,
          required: field.required,
          position: index,
          ...(field.options
            ? { options: field.options }
            : {}),
        })),
      });
    }

    return tx.registrationForm.findUnique({
      where: {
        id: form.id,
      },
      select: formSelection,
    });
  });
};
