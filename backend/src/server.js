// backend/src/server.js
import "dotenv/config";
import express from "express";
import cors from "cors";
import { Agent } from "undici";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import spotifyRoutes from "./routes/spotify.js";
import trendingRoutes from "./routes/trending.js";
import youtubeRoutes from "./routes/youtube.js";
import playlistRoutes from "./routes/playlistRoutes.js";
import lyricsRoutes from "./routes/lyrics.js";

import { openDb } from "./config/sqlite.js";

const app = express();

/* =========================
   Middleware
========================= */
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

/* =========================
   Health
========================= */
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "music-web-backend" });
});

/* =========================
   HTTP fetch helper (undici Agent)
========================= */
const dispatcher = new Agent({
  connect: { family: 4 },
  keepAliveTimeout: 30_000,
  keepAliveMaxTimeout: 30_000,
});

// ✅ generic fetch for ANY external api (Deezer, YouTube, LRCLIB...)
app.locals.httpFetch = async (url, options = {}) => {
  const timeoutMs = options.timeoutMs ?? 15_000;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      dispatcher,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(t);
  }
};

// ✅ keep backwards compatibility with your existing code
app.locals.spotifyFetch = app.locals.httpFetch;

/* =========================
   Routes
========================= */
app.use("/api/spotify", spotifyRoutes);
app.use("/api/spotify", trendingRoutes); // /api/spotify/trending
app.use("/api/youtube", youtubeRoutes);
app.use("/api/playlists", playlistRoutes);
app.use("/api/lyrics", lyricsRoutes);

/* =========================
   Error handler (clean)
========================= */
app.use((err, _req, res, _next) => {
  console.error("UNHANDLED ERROR:", err);
  res.status(500).json({
    ok: false,
    error: "internal_server_error",
    message: err?.message || String(err),
  });
});

const PORT = process.env.PORT || 5000;

/* =========================
   DB init + schema apply
========================= */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// backend/src/server.js -> backend/src -> (../../) -> database/schema.sql
const schemaPath = path.resolve(__dirname, "../../database/schema.sql");

(async () => {
  try {
    const db = await openDb();
    app.locals.db = db;

    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, "utf-8");
      await db.exec(schema);
      console.log("DB schema applied.");
    } else {
      console.warn("schema.sql not found at:", schemaPath);
    }

    app.listen(PORT, () => {
      console.log(`Backend running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("FAILED TO START SERVER:", err);
    process.exit(1);
  }
})();