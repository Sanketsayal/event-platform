
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { landingPageImageUpload } from "../middlewares/landing-page-upload.middleware";

import {
  createEventController,
  getEventsController,
  getEventByIdController,
  updateEventController,
  deleteEventController,
} from "../controllers/event.controller";

import {
  getLandingPageController,
  saveLandingPageController,
  publishLandingPageController,
  unpublishLandingPageController,
} from "../controllers/landing-page.controller";

import {
  uploadLandingPageImageController,
} from "../controllers/landing-page-upload.controller";

import {
  getRegistrationFormController,
  saveRegistrationFormController,
} from "../controllers/registration-form.controller";

const router = Router();

router.use(authenticate);

// Event CRUD
router.post("/", createEventController);
router.get("/", getEventsController);

// Landing page configuration
router.get("/:eventId/landing-page", getLandingPageController);
router.put("/:eventId/landing-page", saveLandingPageController);

// Landing page image upload
router.post(
  "/:eventId/landing-page/image",
  landingPageImageUpload,
  uploadLandingPageImageController,
);

// Registration form configuration
router.get(
  "/:eventId/registration-form",
  getRegistrationFormController,
);
router.put(
  "/:eventId/registration-form",
  saveRegistrationFormController,
);

// Publish and unpublish
router.post("/:eventId/publish", publishLandingPageController);
router.post("/:eventId/unpublish", unpublishLandingPageController);

// Event details and management
router.get("/:eventId", getEventByIdController);
router.patch("/:eventId", updateEventController);
router.delete("/:eventId", deleteEventController);

export default router;
