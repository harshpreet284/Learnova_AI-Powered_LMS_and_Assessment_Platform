import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { AppError } from "../utils/appError.js";
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
  signAuthToken,
} from "../utils/jwt.js";

const BCRYPT_SALT_ROUNDS = 12;

export async function register(req, res) {
  const { name, email, password, role } = req.validatedBody;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError("An account with this email already exists", 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
  });

  const token = signAuthToken(user);
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: {
      user: user.toSafeJSON(),
    },
  });
}

export async function login(req, res) {
  const { email, password } = req.validatedBody;

  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  const token = signAuthToken(user);
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: {
      user: user.toSafeJSON(),
    },
  });
}

export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions());

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
    data: null,
  });
}

export function getCurrentUser(req, res) {
  res.status(200).json({
    success: true,
    message: "Authenticated user retrieved",
    data: {
      user: req.user,
    },
  });
}
