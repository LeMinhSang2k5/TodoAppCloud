import jwt from "jsonwebtoken";
import { getJwtSecret } from "../config/jwt.js";
import User from "../models/User.js";

export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Authorization token required" });
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.user = {
      id: payload.userId,
      email: payload.email ? String(payload.email).toLowerCase().trim() : null,
    };
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

export async function resolveUserEmail(req) {
  if (req.user?.email) return req.user.email;
  if (!req.user?.id) return "";
  const user = await User.findById(req.user.id).select("email").lean();
  const email = user?.email ? String(user.email).toLowerCase().trim() : "";
  if (req.user) req.user.email = email;
  return email;
}
