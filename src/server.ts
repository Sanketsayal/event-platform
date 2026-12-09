
import express from "express";
import { prisma } from "./config/database";
import { errorMiddleware } from "./middlewares/error.middleware";
import authRoutes from "./routes/auth.routes";

const app = express();

const PORT = 5000;

app.use(express.json());
app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
  res.send("Event Platform API is running!");
});

app.get("/events", (req, res) => {
  res.json({
    message: "Events retrieved successfully",
    events: []
  });
});

app.post("/events", (req, res) => {
  res.json({
    message: "Event created successfully"
  });
});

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

app.use(errorMiddleware);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
