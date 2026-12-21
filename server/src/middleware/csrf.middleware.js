import { env } from "../config/env.js";
import { AppError } from "../utils/appError.js";

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function getAllowedOrigin() {
  try {
    return new URL(env.clientUrl).origin;
  } catch {
    return env.clientUrl;
  }
}

export function csrfOriginGuard(req, _res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  const originHeader = req.get("origin");
  const refererHeader = req.get("referer");
  const allowedOrigin = getAllowedOrigin();

  if (originHeader) {
    if (originHeader !== allowedOrigin) {
      return next(new AppError("Forbidden: untrusted request origin", 403));
    }
    return next();
  }

  if (refererHeader) {
    try {
      const refererOrigin = new URL(refererHeader).origin;
      if (refererOrigin !== allowedOrigin) {
        return next(new AppError("Forbidden: untrusted request referer", 403));
      }
    } catch {
      return next(new AppError("Forbidden: invalid request referer", 403));
    }
  }

  return next();
}
