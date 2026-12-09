
import { Router } from "express";

import {
  getPublicEventController,
} from "../controllers/public.controller";

const router = Router();

// Public event access - authentication is not required
router.get("/events/:slug", getPublicEventController);

export default router;
