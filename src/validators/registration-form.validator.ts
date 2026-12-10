
import { z } from "zod";

const fieldTypes = [
  "TEXT",
  "TEXTAREA",
  "EMAIL",
  "PHONE",
  "NUMBER",
  "SELECT",
  "RADIO",
  "CHECKBOX",
  "DATE",
] as const;

const formFieldSchema = z
  .object({
    label: z.string().trim().min(1).max(100),
    type: z.enum(fieldTypes),
    required: z.boolean().default(false),
    options: z.array(z.string().trim().min(1).max(100))
      .max(50)
      .optional(),
  })
  .strict()
  .superRefine((field, ctx) => {
    const choiceTypes = ["SELECT", "RADIO", "CHECKBOX"];
    const needsOptions = choiceTypes.includes(field.type);

    if (needsOptions && (!field.options || field.options.length < 2)) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "At least two options are required for this field type",
      });
    }

    if (!needsOptions && field.options !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Options are only allowed for SELECT, RADIO and CHECKBOX fields",
      });
    }

    if (
      field.options &&
      new Set(field.options.map((option) => option.toLowerCase())).size !==
        field.options.length
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Options must not contain duplicates",
      });
    }
  });

export const saveRegistrationFormSchema = z
  .object({
    title: z.string().trim().min(1).max(150),
    fields: z.array(formFieldSchema).min(1).max(30),
  })
  .strict();

export type SaveRegistrationFormInput = z.infer<
  typeof saveRegistrationFormSchema
>;
