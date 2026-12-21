import { AppError } from "../utils/appError.js";

export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError("Forbidden: you do not have permission for this action", 403)
      );
    }

    return next();
  };
}
