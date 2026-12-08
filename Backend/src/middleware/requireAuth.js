import jwt from "jsonwebtoken";
import { parseCookie } from "cookie";

export function requireAuth(req, res, next) {
  const token = parseCookie(req.headers.cookie ?? "").relay_session;

  if (!token) {
    return res.status(401).json({
      code: "AUTH_REQUIRED",
      error: "Please log in to continue.",
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    if (typeof payload.sub !== "string" || !/^[a-f0-9]{24}$/i.test(payload.sub)) {
      throw new Error("Invalid user ID");
    }

    req.userId = payload.sub;
  } catch {
    return res.status(401).json({
      code: "INVALID_SESSION",
      error: "Your session is invalid or has expired. Please log in again.",
    });
  }

  next();
}
