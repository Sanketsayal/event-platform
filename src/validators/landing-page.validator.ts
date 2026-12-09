
import { z } from "zod";

const sectionTypes = [
  "HERO",
  "ABOUT",
  "HIGHLIGHTS",
  "SCHEDULE",
  "SPEAKERS",
  "SPONSORS",
  "VENUE",
  "FAQ",
  "CONTACT",
] as const;

const sectionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  type: z.enum(sectionTypes),
  title: z.string().trim().min(1).max(150),
  enabled: z.boolean(),
  order: z.number().int().min(0),
  content: z.record(z.string(), z.unknown()),
}).strict();

const themeSchema = z.object({
  template: z.enum(["CLASSIC"]),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  textColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  fontFamily: z.enum(["INTER", "ROBOTO", "POPPINS"]),
}).strict();

export const updateLandingPageSchema = z.object({
  sections: z.array(sectionSchema).max(20),
  theme: themeSchema,
}).strict().superRefine((data, ctx) => {
  const ids = data.sections.map((section) => section.id);
  const orders = data.sections.map((section) => section.order);

  if (new Set(ids).size !== ids.length) {
    ctx.addIssue({
      code: "custom",
      path: ["sections"],
      message: "Section IDs must be unique",
    });
  }

  if (new Set(orders).size !== orders.length) {
    ctx.addIssue({
      code: "custom",
      path: ["sections"],
      message: "Section order values must be unique",
    });
  }
});

export type UpdateLandingPageInput = z.infer<
  typeof updateLandingPageSchema
>;
