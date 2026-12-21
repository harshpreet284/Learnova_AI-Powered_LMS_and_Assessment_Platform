import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { csrfOriginGuard } from "./middleware/csrf.middleware.js";
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import courseRoutes from "./routes/course.routes.js";
import materialRoutes from "./routes/material.routes.js";
import questionRoutes from "./routes/question.routes.js";
import quizRoutes from "./routes/quiz.routes.js";
import studentQuizRoutes from "./routes/studentQuiz.routes.js";
import studentAttemptRoutes from "./routes/studentAttempt.routes.js";
import resultsRoutes from "./routes/results.routes.js";
import enrollmentRoutes from "./routes/enrollment.routes.js";
import studentMaterialRoutes from "./routes/studentMaterial.routes.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error.middleware.js";

const app = express();

app.set("trust proxy", 1);

app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use("/api", csrfOriginGuard);

app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api", materialRoutes);
app.use("/api", questionRoutes);
app.use("/api", quizRoutes);
app.use("/api", studentQuizRoutes);
app.use("/api", studentAttemptRoutes);
app.use("/api", resultsRoutes);
app.use("/api", enrollmentRoutes);
app.use("/api", studentMaterialRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
