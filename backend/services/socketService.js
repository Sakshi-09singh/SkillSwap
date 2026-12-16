import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { ACCESS_COOKIE, getJwtSecret } from "../utils/auth.js";

function readCookie(header, name) {
  const prefix = `${name}=`;
  const value = header?.split(";").map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(prefix));
  return value?.slice(prefix.length);
}

export function createSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    const origin = socket.handshake.headers.origin;
    if (origin && process.env.CLIENT_URL) {
      try {
        if (new URL(origin).origin !== new URL(process.env.CLIENT_URL).origin) {
          next(new Error("This origin is not allowed."));
          return;
        }
      } catch {
        next(new Error("Socket origin is invalid."));
        return;
      }
    }

    const token = readCookie(socket.handshake.headers.cookie, ACCESS_COOKIE);
    if (!token) {
      next(new Error("Authentication required."));
      return;
    }

    let payload;
    try {
      payload = jwt.verify(token, getJwtSecret());
    } catch {
      next(new Error("Authentication required."));
      return;
    }

    let user;
    try {
      user = await User.findById(payload.sub).select("+sessionVersion");
    } catch (error) {
      next(error);
      return;
    }
    if (!user || user.sessionVersion !== payload.version) {
      next(new Error("Authentication required."));
      return;
    }

    socket.data.userId = user.id;
    socket.data.accessExpiresAt = payload.exp * 1000;
    next();
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.data.userId}`);
    const timeout = setTimeout(
      () => socket.disconnect(true),
      Math.max(0, socket.data.accessExpiresAt - Date.now())
    );
    socket.on("disconnect", () => clearTimeout(timeout));
  });

  return io;
}

export function disconnectUserSockets(io, userId) {
  io?.in(`user:${userId}`).disconnectSockets(true);
}
