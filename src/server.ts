
import express from "express";
import cookieParser from "cookie-parser";
import path from "node:path";

import { prisma } from "./config/database";
import { errorMiddleware } from "./middlewares/error.middleware";

import authRoutes from "./routes/auth.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import eventRoutes from "./routes/event.routes";
import publicRoutes from "./routes/public.routes";
import ticketCategoryRoutes from "./routes/ticket-category.routes";
import registrationManagementRoutes from "./routes/registration-management.routes";

const app = express();
const PORT = 5000;

app.use(express.json());
app.use(cookieParser());

// Publicly serve uploaded landing page images.
app.use(
  "/uploads",
  express.static(path.resolve(process.cwd(), "uploads")),
);

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/events", ticketCategoryRoutes);
app.use("/api/registrations", registrationManagementRoutes);
app.use("/api/public", publicRoutes);

app.get("/", (_req, res) => {
  res.status(200).json({
    message: "Event Platform API is running",
  });
});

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

app.use(errorMiddleware);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
