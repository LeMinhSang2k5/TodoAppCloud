import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { getJwtSecret } from "../config/jwt.js";
import User from "../models/User.js";
import { isValidEmail } from "../utils/validation.js";

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { userId: String(user._id), email: user.email },
    getJwtSecret(),
    { expiresIn: "7d" }
  );
}

function ensureDatabaseReady(res) {
  if (mongoose.connection.readyState === 1) return true;
  res.status(503).json({
    message: "Database is not connected. Please set MONGODB_URI in .env and restart the server.",
  });
  return false;
}

// POST /api/auth/register
router.post("/register", async (req, res, next) => {
  try {
    if (!ensureDatabaseReady(res)) return;

    const fullName = req.body?.fullName ?? req.body?.name;
    const gmail = req.body?.gmail ?? req.body?.email;
    const password = req.body?.password;
    const confirmPassword = req.body?.confirmPassword;

    if (!fullName?.trim() || !gmail?.trim() || !password) {
      return res.status(400).json({ message: "Full name, email and password are required" });
    }

    const normalizedEmail = gmail.toLowerCase().trim();
    if (!isValidEmail(normalizedEmail)) {
      return res.status(400).json({ message: "Please provide a valid email address" });
    }

    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ message: "Password confirmation does not match" });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: "Email already in use. Please log in." });
    }

    const user = await User.create({
      name: fullName.trim().slice(0, 120),
      email: normalizedEmail,
      password,
    });
    const token = signToken(user);

    return res.status(201).json({ token, user });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: "Email already in use. Please log in." });
    }
    return next(err);
  }
});

// POST /api/auth/login
router.post("/login", async (req, res, next) => {
  try {
    if (!ensureDatabaseReady(res)) return;

    const gmail = req.body?.gmail ?? req.body?.email;
    const password = req.body?.password;

    if (!gmail?.trim() || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const normalizedEmail = gmail.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    return next(err);
  }
});

export default router;
