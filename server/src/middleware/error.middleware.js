import { env } from "../config/env.js";

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    errors: [],
  });
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "An unexpected error occurred";
  let errors = Array.isArray(err.errors) ? err.errors : [];

  if (err.name === "ValidationError" && err.errors) {
    statusCode = 422;
    message = "Validation failed";
    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path || "identifier"}`;
    errors = [];
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyPattern || {})[0] || "resource";
    message = `A record with this ${duplicateField} already exists`;
    errors = [{ field: duplicateField, message }];
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Invalid or expired authentication token";
    errors = [];
  } else if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON request body";
    errors = [];
  }

  if (statusCode >= 500 && env.nodeEnv === "production") {
    message = "Internal server error";
  }

  if (env.nodeEnv !== "production" && statusCode >= 500) {
    console.error("[error]", err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}
