
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";

import {
  createEventController,
  getEventsController,
  getEventByIdController,
  updateEventController,
  deleteEventController,
} from "../controllers/event.controller";

const router = Router();

router.use(authenticate);

router.post("/", createEventController);
router.get("/", getEventsController);
router.get("/:eventId", getEventByIdController);
router.patch("/:eventId", updateEventController);
router.delete("/:eventId", deleteEventController);

export default router;
