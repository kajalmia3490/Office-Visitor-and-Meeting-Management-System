import { Server } from "socket.io";
import { env } from "./config/env.js";
import { getUserById } from "./modules/auth/auth.service.js";
import { extractBearerToken, verifyAccessToken } from "./utils/jwt.js";
import { logger } from "./utils/logger.js";

let io = null;

export const userRoom = (userId) => `user:${userId}`;

/**
 * Optional real-time delivery. Clients connect with a JWT access token
 * (`auth.token` or `Authorization: Bearer ...`) and join a private room.
 */
export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.clientOrigins, credentials: true },
  });

  io.use(async (socket, next) => {
    try {
      const headerToken = extractBearerToken(
        socket.handshake.headers.authorization,
      );
      const token = socket.handshake.auth?.token || headerToken;
      if (!token) return next(new Error("UNAUTHENTICATED"));

      const payload = verifyAccessToken(token);
      const user = await getUserById(payload.sub);
      if (!user || !user.isActive) return next(new Error("UNAUTHENTICATED"));

      socket.data.user = { id: String(user._id), role: user.role };
      return next();
    } catch (err) {
      return next(err);
    }
  });

  io.on("connection", (socket) => {
    socket.join(userRoom(socket.data.user.id));
    logger.debug(`Socket connected for user ${socket.data.user.id}`);
  });

  return io;
}

export function emitToUser(userId, event, payload) {
  if (!io) return;
  io.to(userRoom(userId)).emit(event, payload);
}

export async function closeSocket() {
  if (!io) return;
  await new Promise((resolve) => io.close(resolve));
  io = null;
}
