// backend/src/server.js
import "dotenv/config";
import express from "express";
import cors from "cors";
import { Agent } from "undici";
import spotifyRoutes from "./routes/spotify.js";
import youtubeRoutes from "./routes/youtube.js"; // ✅ add

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());

app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "music-web-backend" });
});

const spotifyDispatcher = new Agent({
  connect: { family: 4 },
  keepAliveTimeout: 30_000,
  keepAliveMaxTimeout: 30_000,
});

app.locals.spotifyFetch = async (url, options = {}) => {
  const timeoutMs = 15_000;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      dispatcher: spotifyDispatcher,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(t);
  }
};

// Routes
app.use("/api/spotify", spotifyRoutes);
app.use("/api/youtube", youtubeRoutes); // ✅ add

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});