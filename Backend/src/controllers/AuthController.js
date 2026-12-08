import bcrypt from "bcrypt";
import User from "../models/User.js";
import jwt from "jsonwebtoken";

export async function signup(req, res) {
  const rawUsername = req.body?.username;
  const password = req.body?.password;
  const username =
    typeof rawUsername === "string" ? rawUsername.trim().toLowerCase() : "";

  if (!/^[a-z0-9_]{3,24}$/.test(username)) {
    return res.status(400).json({
      code: "INVALID_USERNAME",
      error: "Username must be 3–24 letters, numbers, or underscores.",
    });
  }

  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({
      code: "INVALID_PASSWORD",
      error: "Password must be at least 8 characters and at most 72 UTF-8 bytes.",
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ username, passwordHash });

    return res.status(201).json({
      code: "USER_CREATED",
      message: "User created successfully.",
      id: user.id,
      username: user.username,
      createdAt: user.createdAt,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        code: "USERNAME_TAKEN",
        error: "Username already taken.",
      });
    }

    return res.status(500).json({
      code: "SIGNUP_FAILED",
      error: "Could not create account.",
    });
  }
}

export async function login(req, res) {
  const rawUsername = req.body?.username;
  const password = req.body?.password;
  const username =
    typeof rawUsername === "string" ? rawUsername.trim().toLowerCase() : "";

  if (
    !/^[a-z0-9_]{3,24}$/.test(username) ||
    typeof password !== "string" ||
    password.length === 0 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({
      code: "INVALID_LOGIN_INPUT",
      error: "Enter a valid username and password.",
    });
  }

  try {
    const user = await User.findOne({ username }).select("+passwordHash");

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({
        code: "INVALID_CREDENTIALS",
        error: "Incorrect username or password.",
      });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
      return res.status(500).json({
        code: "LOGIN_UNAVAILABLE",
        error: "Login is temporarily unavailable.",
      });
    }

    const token = jwt.sign({}, secret, {
      subject: user.id,
      algorithm: "HS256",
      expiresIn: "8h",
    });

    res.cookie("relay_session", token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge: 8 * 60 * 60 * 1000,
      path: "/",
    });

    return res.status(200).json({
      code: "LOGIN_SUCCESS",
      message: "Logged in successfully.",
      id: user.id,
      username: user.username,
    });
  } catch (error) {
    console.error("Login failed:", error.name);

    return res.status(500).json({
      code: "LOGIN_FAILED",
      error: "Could not log in. Please try again.",
    });
  }
}

export async function getMe(req, res) {
  try {
    const user = await User.findById(req.userId).select("username");

    if (!user) {
      return res.status(401).json({
        code: "INVALID_SESSION",
        error: "Please log in again.",
      });
    }

    return res.status(200).json({
      id: user.id,
      username: user.username,
    });
  } catch {
    return res.status(500).json({
      code: "PROFILE_LOAD_FAILED",
      error: "Could not load your profile.",
    });
  }
}

export async function updateAvatar(req, res) {
  const rawUrl = req.body?.avatarUrl;

  if (typeof rawUrl !== "string" || rawUrl.length > 2048) {
    return res.status(400).json({ error: "Enter a valid HTTPS image URL." });
  }

  let avatarUrl = "";
  const value = rawUrl.trim();

  if (value) {
    try {
      const url = new URL(value);

      if (url.protocol !== "https:" || url.username || url.password) {
        return res.status(400).json({ error: "Enter a valid HTTPS image URL." });
      }

      avatarUrl = url.href;
      if (avatarUrl.length > 2048) {
        return res.status(400).json({ error: "Image URL is too long." });
      }
    } catch {
      return res.status(400).json({ error: "Enter a valid HTTPS image URL." });
    }
  }

  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { avatarUrl },
      { new: true, runValidators: true },
    ).select("username avatarUrl");

    if (!user) {
      return res.status(401).json({ error: "Please log in again." });
    }

    return res.json({
      id: user.id,
      username: user.username,
      avatarUrl: user.avatarUrl,
    });
  } catch {
    return res.status(500).json({ error: "Could not update profile photo." });
  }
}

export function logout(_req, res) {
  res.clearCookie("relay_session", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  return res.status(200).json({
    code: "LOGOUT_SUCCESS",
    message: "Logged out successfully.",
  });
}