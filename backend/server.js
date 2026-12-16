import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import marketplaceRoutes from "./routes/marketplaceRoutes.js";
import { sendUpcomingSessionReminders } from "./services/sessionReminderService.js";
import { createSocketServer } from "./services/socketService.js";

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = createSocketServer(httpServer);
app.set("io", io);

// Middleware
app.use(helmet());

app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/uploads", express.static(path.join(path.dirname(fileURLToPath(import.meta.url)), "uploads")));

app.use("/api/auth", authRoutes);

// Health check API
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to SkillSwap API",
  });
});

// API health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "SkillSwap backend is running",
    environment: process.env.NODE_ENV,
  });
});

app.use("/api/admin", adminRoutes);
app.use("/api", marketplaceRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found." });
});

app.use((error, req, res, next) => {
  console.error("API request failed:", error);
  const statusCode = error.statusCode || (error.code === "LIMIT_FILE_SIZE" ? 413 : error.message?.startsWith("Upload a ") ? 400 : 500);
  res.status(statusCode).json({
    success: false,
    message: statusCode !== 500 ? error.message : "Something went wrong. Please try again.",
  });
});

// Start server after database connection
const startServer = async () => {
  try {
    await connectDB();

    sendUpcomingSessionReminders().catch((error) => {
      console.error("Session reminder check failed:", error.message);
    });
    setInterval(() => {
      sendUpcomingSessionReminders().catch((error) => {
        console.error("Session reminder check failed:", error.message);
      });
    }, 30 * 60 * 1000);

    const PORT = process.env.PORT || 5000;

    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();