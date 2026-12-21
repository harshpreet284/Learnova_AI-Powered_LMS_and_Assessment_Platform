import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "./appError.js";

export const AUTH_COOKIE_NAME = "learnova_token";
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.nodeEnv === "production",
    path: "/",
    maxAge: TOKEN_TTL_MS,
  };
}

export function getClearAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.nodeEnv === "production",
    path: "/",
  };
}

export function signAuthToken(user) {
  if (!env.jwtSecret) {
    throw new AppError("JWT secret is not configured", 500);
  }

  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: "7d" }
  );
}

export function verifyAuthToken(token) {
  if (!env.jwtSecret) {
    throw new AppError("JWT secret is not configured", 500);
  }

  return jwt.verify(token, env.jwtSecret);
}
