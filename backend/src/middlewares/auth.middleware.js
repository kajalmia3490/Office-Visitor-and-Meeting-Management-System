import { getUserById } from "../modules/auth/auth.service.js";
import { extractBearerToken, verifyAccessToken } from "../utils/jwt.js";
import { ApiError } from "../utils/ApiError.js";

/**
 * Requires a valid JWT access token and attaches the application user
 * (with its server-side role) to `req.user`.
 */
export async function authenticate(req, res, next) {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) throw ApiError.unauthenticated();

    const payload = verifyAccessToken(token);
    const user = await getUserById(payload.sub);
    if (!user) throw ApiError.unauthenticated();
    if (!user.isActive) {
      throw ApiError.forbidden("Your account is inactive", "ACCOUNT_INACTIVE");
    }

    req.user = user;
    req.auth = { token, payload };
    return next();
  } catch (err) {
    return next(err);
  }
}
