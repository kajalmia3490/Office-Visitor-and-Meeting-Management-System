import bcrypt from "bcryptjs";
import { User } from "../users/user.model.js";
import { ROLES } from "../../config/constants.js";
import { signAccessToken } from "../../utils/jwt.js";
import { ApiError } from "../../utils/ApiError.js";

const SALT_ROUNDS = 10;

export async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

function issueTokenForUser(user) {
  return signAccessToken({
    sub: String(user._id),
    email: user.email,
    role: user.role,
  });
}

async function loadSafeUser(userId) {
  return User.findById(userId).populate({
    path: "department",
    select: "name code",
  });
}

export async function registerWithPassword({ name, email, password, phone }) {
  const normalizedEmail = String(email || "")
    .trim()
    .toLowerCase();
  const trimmedName = String(name || "").trim();

  if (!trimmedName || !normalizedEmail || !password) {
    throw ApiError.validation("Name, email, and password are required");
  }

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw ApiError.conflict("An account with this email already exists", "EMAIL_EXISTS");
  }

  let user;
  try {
    user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      phone: phone?.trim() || undefined,
      passwordHash: await hashPassword(password),
      role: ROLES.EMPLOYEE,
      lastLoginAt: new Date(),
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw ApiError.conflict("An account with this email already exists", "EMAIL_EXISTS");
    }
    throw err;
  }

  const accessToken = issueTokenForUser(user);
  const safeUser = await loadSafeUser(user._id);
  return { accessToken, user: safeUser };
}

export async function loginWithPassword(email, password) {
  const normalizedEmail = String(email || "")
    .trim()
    .toLowerCase();
  if (!normalizedEmail || !password) {
    throw ApiError.validation("Email and password are required");
  }

  const user = await User.findOne({ email: normalizedEmail }).select(
    "+passwordHash",
  );
  if (!user?.passwordHash) {
    throw ApiError.unauthenticated("Invalid email or password");
  }
  if (!user.isActive) {
    throw ApiError.forbidden("Your account is inactive", "ACCOUNT_INACTIVE");
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw ApiError.unauthenticated("Invalid email or password");
  }

  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = issueTokenForUser(user);
  const safeUser = await loadSafeUser(user._id);
  return { accessToken, user: safeUser };
}

export async function getUserById(userId) {
  if (!userId) return null;
  return User.findById(userId).populate({
    path: "department",
    select: "name code",
  });
}
