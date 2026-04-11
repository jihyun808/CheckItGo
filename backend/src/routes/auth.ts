import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createUser, getUserByEmail } from "../services/db";

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

function generateToken(user: { id: string; email: string }): string {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, {
    expiresIn: "7d",
  });
}

/** POST /api/auth/signup */
router.post("/signup", async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "EMAIL_AND_PASSWORD_REQUIRED" });
    return;
  }

  if (getUserByEmail(email)) {
    res.status(409).json({ error: "EMAIL_ALREADY_EXISTS" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = createUser(email, passwordHash);

  const accessToken = generateToken({ id: user.id, email: user.email });
  res.status(201).json({
    accessToken,
    user: { id: user.id, email: user.email },
  });
});

/** POST /api/auth/login */
router.post("/login", async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "EMAIL_AND_PASSWORD_REQUIRED" });
    return;
  }

  const user = getUserByEmail(email);
  if (!user) {
    res.status(401).json({ error: "INVALID_CREDENTIALS" });
    return;
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    res.status(401).json({ error: "INVALID_CREDENTIALS" });
    return;
  }

  const accessToken = generateToken({ id: user.id, email: user.email });
  res.json({
    accessToken,
    user: { id: user.id, email: user.email },
  });
});

export { router as authRouter };
