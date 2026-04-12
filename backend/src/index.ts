import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import express from "express";
import cors from "cors";
import { authRouter } from "./routes/auth";
import { recommendRouter } from "./routes/recommend";
import { librariesRouter } from "./routes/libraries";
import { transportRouter } from "./routes/transport";
import { reviewRouter } from "./routes/review";
import { errorHandler } from "./middleware/error";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: process.env.FRONTEND_URL ? [process.env.FRONTEND_URL, 'http://localhost:8081'] : true,
  credentials: true,
}));
app.use(express.json());

// Routes
app.use("/api/auth", authRouter);
app.use("/api", recommendRouter);
app.use("/api", librariesRouter);
app.use("/api", transportRouter);
app.use("/api", reviewRouter);

// Health check
app.get("/", (_req, res) => {
  res.json({ status: "ok", service: "CheckItGo API" });
});

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`CheckItGo backend running on port ${PORT}`);
});

export default app;
