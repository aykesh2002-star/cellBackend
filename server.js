
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import rateLimit from "express-rate-limit";

import chatRoutes from "./routes/chatRoutes.js";
import phoneRoutes from "./routes/phoneRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Validate required environment variables.
if (
  !process.env.OPENROUTER_API_KEY ||
  !process.env.SUPABASE_URL ||
  !process.env.SUPABASE_ANON_KEY
) {
  throw new Error("Missing required backend environment variables.");
}

// Security headers.
app.use(helmet());

// CORS configuration.
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Parse JSON requests.
app.use(express.json({ limit: "1mb" }));

// General API rate limiting.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", apiLimiter);

// Health check.
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "CellSense AI backend is running.",
  });
});

// Public phone routes.
app.use("/api/phones", phoneRoutes);

// Protected chat routes.
app.use("/api/chat", chatRoutes);

// Handle unknown routes.
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found.",
  });
});

// General error handler.
app.use((error, req, res, next) => {
  console.error("Server error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

// Start server for Render.
app.listen(PORT, "0.0.0.0", () => {
  console.log(`CellSense AI backend running on port ${PORT}`);
});
