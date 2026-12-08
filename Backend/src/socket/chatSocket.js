import { Server } from "socket.io";
import { parseCookie } from "cookie";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Message from "../models/Message.js";

export function setupChatSocket(httpServer) {
  const appOrigin = process.env.APP_ORIGIN || "http://localhost:5173";

  const io = new Server(httpServer, {
    cors: { origin: appOrigin, credentials: true },
    allowRequest: (req, accept) => {
      const origin = req.headers.origin;
      accept(null, !origin || origin === appOrigin);
    },
    maxHttpBufferSize: 8192,
  });

  io.use(async (socket, next) => {
    const token = parseCookie(socket.request.headers.cookie ?? "").relay_session;

    if (!token) {
      return next(new Error("Please log in to join the chat."));
    }

    try {
      const { sub, exp } = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ["HS256"],
      });

    //   const user = await User.findById(sub).select("username");

    //   if (!user) {
    //     return next(new Error("User account was not found."));
    //   }

    //   socket.data.user = { id: user.id, username: user.username };
    //   socket.data.expiresAt = exp * 1000;
    //   next();
    // } catch {
    //   next(new Error("Could not authenticate the chat connection."));
    // }
    const user = await User.findById(sub).select("username avatarUrl");

    if (!user) {
      return next(new Error("User account was not found."));
    }

    socket.data.user = {
      id: user.id,
      username: user.username,
      avatarUrl: user.avatarUrl || "",
    };

    socket.data.expiresAt = exp * 1000;
    next();
  } catch {
    next(new Error("Could not authenticate the chat connection."));
  }
  });

  const onlineUsers = new Map();

function broadcastPresence() {
  const users = Array.from(onlineUsers.values(), ({ user }) => user);
  io.emit("presence:update", users);
}

  io.on("connection", (socket) => {
    const user = socket.data.user;
    const entry = onlineUsers.get(user.id) ?? { user, sockets: new Set() };
    entry.user = user;
entry.sockets.add(socket.id);
onlineUsers.set(user.id, entry);
broadcastPresence();
    const expiryTimer = setTimeout(
      () => socket.disconnect(true),
      Math.max(0, socket.data.expiresAt - Date.now()),
    );

    // socket.on("disconnect", () => clearTimeout(expiryTimer));
    socket.on("disconnect", () => {
  clearTimeout(expiryTimer);

  entry.sockets.delete(socket.id);
  if (entry.sockets.size === 0) {
    onlineUsers.delete(user.id);
  }

  broadcastPresence();
});

    socket.on("message:send", async (payload, acknowledge) => {
      if (typeof acknowledge !== "function") return;

      const text = typeof payload?.text === "string" ? payload.text.trim() : "";

      if (!text || text.length > 2000) {
        return acknowledge({
          error: "Message must be between 1 and 2000 characters.",
        });
      }

      try {
        const saved = await Message.create({
          userId: user.id,
          username: user.username,
          text,
        });

        const message = {
          id: saved.id,
          userId: String(saved.userId),
          username: saved.username,
          avatarUrl: user.avatarUrl,
          text: saved.text,
          createdAt: saved.createdAt,
        };

        io.emit("message:new", message);
        acknowledge({ message });
      } catch {
        acknowledge({ error: "Could not save your message." });
      }
    });
  });
}