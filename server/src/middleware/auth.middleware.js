import { User } from "../models/User.js";
import { AppError } from "../utils/appError.js";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "../utils/jwt.js";

export async function requireAuth(req, _res, next) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];

  if (!token) {
    return next(new AppError("Authentication required", 401));
  }

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch {
    return next(new AppError("Invalid or expired authentication token", 401));
  }

  if (!payload?.sub) {
    return next(new AppError("Invalid or expired authentication token", 401));
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    return next(new AppError("Authentication required", 401));
  }

  req.user = user.toSafeJSON();
  return next();
}
