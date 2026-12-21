import { Router } from "express";
import { getDatabaseStatus } from "../config/db.js";
import { env } from "../config/env.js";

const router = Router();

router.get("/health", (_req, res) => {
  const database = getDatabaseStatus();
  const isHealthy = database === "connected";

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    message: isHealthy
      ? "Learnova API is running"
      : "Learnova API is unavailable (database not connected)",
    data: {
      service: "learnova-server",
      environment: env.nodeEnv,
      database,
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
