import express from "express";
import cookieParser from "cookie-parser";

import { prisma } from "./config/database";
import { errorMiddleware } from "./middlewares/error.middleware";

import authRoutes from "./routes/auth.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import eventRoutes from "./routes/event.routes";
import publicRoutes from "./routes/public.routes";
import ticketCategoryRoutes from "./routes/ticket-category.routes";
import registrationManagementRoutes from "./routes/registration-management.routes";
import registrationRoutes from "./routes/registration.routes";

const app = express();

const PORT = 5000;

// Global middleware
app.use(express.json());
app.use(cookieParser());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/events", ticketCategoryRoutes);
app.use("/api/registrations", registrationManagementRoutes);
app.use("/api/public", registrationRoutes);

// Public routes (authentication not required)
app.use("/api/public", publicRoutes);

// Root endpoint
app.get("/", (_req, res) => {
  res.send("Event Platform API is running!");
});

// Temporary event endpoints (we'll implement these properly later)
app.get("/events", (_req, res) => {
  res.json({
    message: "Events retrieved successfully",
    events: [],
  });
});

app.post("/events", (_req, res) => {
  res.json({
    message: "Event created successfully",
  });
});

// Database health check
app.get("/health/db", async (_req, res) => {
  try {
    const organizationCount = await prisma.organization.count();

    res.json({
      status: "ok",
      database: "connected",
      organizationCount,
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    res.status(500).json({
      status: "error",
      database: "disconnected",
    });
  }
});

// Centralized error handler (must be after routes)
app.use(errorMiddleware);

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});