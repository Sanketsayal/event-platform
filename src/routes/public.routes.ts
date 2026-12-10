
import { Router } from "express";

import {
  getPublicEventController,
  getPublicRegistrationDetailsController,
} from "../controllers/public.controller";

import {
  submitPublicRegistrationController,
} from "../controllers/public-registration.controller";

const router = Router();

// Public event access - authentication is not required
router.get("/events/:slug", getPublicEventController);

// Public registration form and ticket category details
router.get(
  "/events/:slug/registration",
  getPublicRegistrationDetailsController
);

// Submit a participant registration
router.post(
  "/events/:slug/registrations",
  submitPublicRegistrationController
);

export default router;
