import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";

import {
  getOverview,
  getEvents,
  getRecentRegistrationsController,
} from "../controllers/dashboard.controller";

const router = Router();

// All dashboard routes require authentication
router.use(authenticate);

router.get("/overview", getOverview);
router.get("/events", getEvents);
router.get(
  "/recent-registrations",
  getRecentRegistrationsController
);

export default router;