
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";

import {
  createEventController,
  getEventsController,
  getEventByIdController,
} from "../controllers/event.controller";

const router = Router();

router.use(authenticate);

router.post("/", createEventController);
router.get("/", getEventsController);
router.get("/:eventId", getEventByIdController);

export default router;
