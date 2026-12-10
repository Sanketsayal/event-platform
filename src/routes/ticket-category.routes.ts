
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";

import {
  getTicketCategoriesController,
  createTicketCategoryController,
  updateTicketCategoryController,
  deleteTicketCategoryController,
} from "../controllers/ticket-category.controller";

const router = Router();

router.use(authenticate);

router.get("/:eventId/ticket-categories", getTicketCategoriesController);
router.post("/:eventId/ticket-categories", createTicketCategoryController);

router.patch(
  "/:eventId/ticket-categories/:categoryId",
  updateTicketCategoryController,
);

router.delete(
  "/:eventId/ticket-categories/:categoryId",
  deleteTicketCategoryController,
);

export default router;
