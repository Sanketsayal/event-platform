
import express from "express";
import cookieParser from "cookie-parser";
import path from "node:path";
import { existsSync } from "node:fs";

import { prisma } from "./config/database";
import { errorMiddleware } from "./middlewares/error.middleware";

import authRoutes from "./routes/auth.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import eventRoutes from "./routes/event.routes";
import publicRoutes from "./routes/public.routes";
import ticketCategoryRoutes from "./routes/ticket-category.routes";
import registrationManagementRoutes from "./routes/registration-management.routes";
import organizationRoutes from "./routes/organization.routes";

const app = express();

const PORT = Number(process.env.PORT) || 5000;

const clientDistPath = path.resolve(
  process.cwd(),
  "client",
  "dist",
);

app.use(express.json());
app.use(cookieParser());

// Serve locally uploaded images.
// Production image uploads use Cloudinary.
app.use(
  "/uploads",
  express.static(path.resolve(process.cwd(), "uploads")),
);

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/events", ticketCategoryRoutes);
app.use("/api/registrations", registrationManagementRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/organization", organizationRoutes);

// Database health check
app.get("/health/db", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      message: "Database connection successful",
    });
  } catch {
    res.status(500).json({
      message: "Database connection failed",
    });
  }
});

// General health check for hosting providers
app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Event Platform API is running",
  });
});

// Return JSON for unknown API endpoints.
app.use("/api", (_req, res) => {
  res.status(404).json({
    message: "API endpoint not found",
  });
});

// Serve the React production build when available.
if (existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));

  // React Router fallback for frontend routes.
  app.get(/.*/, (_req, res) => {
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
} else {
  // Local backend-only fallback.
  app.get("/", (_req, res) => {
    res.status(200).json({
      message: "Event Platform API is running",
    });
  });
}

app.use(errorMiddleware);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
