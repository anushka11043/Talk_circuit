import express from "express";
import mongoose from "mongoose";
import User from "./models/User.js";
import authRoutes from "./routes/authRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import { createServer } from "node:http";
import { setupChatSocket } from "./socket/chatSocket.js";

const app = express();
const httpServer = createServer(app);
setupChatSocket(httpServer);

const port = Number(process.env.PORT || 3000);

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);

app.get("/api/health", (_req, res) => {
  const connected = mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected",
  });
});

try {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing in Backend/.env");
  }

  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log("MongoDB connected");

  await User.init();

  httpServer.listen(port, () => {
    console.log(`Backend running on http://localhost:${port}`);
  });
} catch (error) {
  console.error("MongoDB connection failed:", error.message);
  process.exitCode = 1;
}