
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";
import { requireOrganizationAdmin } from "../middlewares/organization-admin.middleware";
import { organizationLogoUpload } from "../middlewares/organization-logo-upload.middleware";

import {
  getOrganizationSettingsController,
  updateOrganizationSettingsController,
} from "../controllers/organization.controller";

import {
  uploadOrganizationLogoController,
} from "../controllers/organization-logo-upload.controller";

const router = Router();

router.use(authenticate);

router.get("/settings", getOrganizationSettingsController);
router.patch("/settings", updateOrganizationSettingsController);

router.post(
  "/logo",
  requireOrganizationAdmin,
  organizationLogoUpload,
  uploadOrganizationLogoController,
);

export default router;
