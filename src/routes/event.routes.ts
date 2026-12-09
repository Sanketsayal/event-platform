
import { Router } from "express";

import { authenticate } from "../middlewares/auth.middleware";
import { createEventController } from "../controllers/event.controller";

const router = Router();

// All event routes require authentication.
router.use(authenticate);

router.post("/", createEventController);

export default router;
