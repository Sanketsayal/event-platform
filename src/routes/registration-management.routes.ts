
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";

import {
  getRegistrationsController,
  exportRegistrationsController,
  cancelRegistrationController,
} from "../controllers/registration-management.controller";

const router = Router();

router.use(authenticate);

router.get("/export", exportRegistrationsController);
router.get("/", getRegistrationsController);

router.patch(
  "/:registrationId/cancel",
  cancelRegistrationController,
);

export default router;
