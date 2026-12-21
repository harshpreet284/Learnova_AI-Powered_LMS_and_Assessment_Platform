import { Router } from "express";
import { getDatabaseStatus } from "../config/db.js";
import { env } from "../config/env.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Learnova API is running",
    data: {
      service: "learnova-server",
      environment: env.nodeEnv,
      database: getDatabaseStatus(),
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
