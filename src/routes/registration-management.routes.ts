import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";

import {
  getRegistrationsController,
} from "../controllers/registration-management.controller";

const router = Router();

router.use(authenticate);

router.get("/", getRegistrationsController);

export default router;