import { z } from "zod";
import * as authService from "./auth.service.js";
import { sendCreated, sendSuccess } from "../../utils/response.js";
import { ApiError } from "../../utils/ApiError.js";

const loginSchema = z.object({
  email: z.string().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
  email: z.string().email("Valid email is required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

export async function register(req, res) {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    throw ApiError.validation("Validation failed", parsed.error.flatten());
  }

  const { accessToken, user } = await authService.registerWithPassword({
    name: parsed.data.name,
    email: parsed.data.email,
    password: parsed.data.password,
    phone: parsed.data.phone || undefined,
  });

  return sendCreated(res, "Account created successfully", { accessToken, user });
}

export async function login(req, res) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    throw ApiError.validation("Validation failed", parsed.error.flatten());
  }

  const { accessToken, user } = await authService.loginWithPassword(
    parsed.data.email,
    parsed.data.password,
  );

  return sendSuccess(res, {
    message: "Logged in successfully",
    data: { accessToken, user },
  });
}

export async function me(req, res) {
  return sendSuccess(res, {
    message: "Authenticated user",
    data: { user: req.user },
  });
}

export async function logout(req, res) {
  // Stateless JWT: client discards the access token.
  return sendSuccess(res, { message: "Logged out successfully" });
}
