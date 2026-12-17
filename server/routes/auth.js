import { Router } from "express";
import { z } from "zod";
import {
  clearSessionCookie,
  createSessionToken,
  hashPassword,
  setSessionCookie,
  verifyPassword,
} from "../services/authService.js";
import { ApiError } from "../utils/apiError.js";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name (at least 2 characters).").max(80),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export function createAuthRouter(db) {
  const router = Router();

  router.get("/me", (req, res) => {
    res.json({ user: req.user ?? null });
  });

  router.post("/register", (req, res, next) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(
          400,
          parsed.error.issues[0]?.message || "Invalid registration details.",
        );
      }

      const { name, email, password } = parsed.data;
      if (db.findUserByEmail(email)) {
        throw new ApiError(409, "An account with this email already exists.");
      }

      const { salt, hash } = hashPassword(password);
      const user = db.createUser({ name, email, passwordHash: hash, salt });
      db.claimWorkspacePortfolios(req.workspaceId, user.id);

      setSessionCookie(res, createSessionToken(user.id));
      res.status(201).json({ user });
    } catch (error) {
      next(error);
    }
  });

  router.post("/login", (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ApiError(
          400,
          parsed.error.issues[0]?.message || "Invalid login details.",
        );
      }

      const { email, password } = parsed.data;
      const userRecord = db.findUserByEmail(email);
      if (
        !userRecord ||
        !verifyPassword(password, userRecord.salt, userRecord.passwordHash)
      ) {
        throw new ApiError(401, "Invalid email or password.");
      }

      db.claimWorkspacePortfolios(req.workspaceId, userRecord.id);
      setSessionCookie(res, createSessionToken(userRecord.id));
      res.json({
        user: {
          id: userRecord.id,
          name: userRecord.name,
          email: userRecord.email,
          createdAt: userRecord.createdAt,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/logout", (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  return router;
}
