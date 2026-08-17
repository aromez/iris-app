// backend/src/routes/youtube.js
import express from "express";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const router = express.Router();

// ---------- Simple in-memory cache (TTL) ----------
const CACHE_TTL_MS = Number(process.env.YTMUSIC_CACHE_TTL_MS || 7 * 60 * 1000); // 7 min
const cache = new Map(); // key -> { value, expiresAt }

function getCache(key) {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    cache.delete(key);
    return null;
  }
  return hit.value;
}

function setCache(key, value) {
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function normalizeQ(q) {
  return String(q || "").trim().replace(/\s+/g, " ");
}

// ---------- Python runner (ytmusicapi lookup) ----------
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// You can change this if your file lives elsewhere
const PY_SCRIPT = path.resolve(__dirname, "../services/ytmusic_lookup.py");

// python executable (set to python3 on linux)
const PYTHON_BIN = process.env.PYTHON_BIN || "python3";

function runYtMusicLookup(q) {
  return new Promise((resolve, reject) => {
    const proc = spawn(PYTHON_BIN, [PY_SCRIPT, q], {
      stdio: ["ignore", "pipe", "pipe"],
    });

    let out = "";
    let err = "";

    proc.stdout.on("data", (d) => (out += d.toString()));
    proc.stderr.on("data", (d) => (err += d.toString()));

    proc.on("close", (code) => {
      if (code !== 0) {
        return reject(new Error(`ytmusic lookup failed (code=${code}): ${err || out}`));
      }
      try {
        const parsed = JSON.parse(out);
        resolve(parsed);
      } catch (e) {
        reject(new Error(`ytmusic lookup returned non-JSON: ${out.slice(0, 200)}`));
      }
    });
  });
}

router.get("/search", async (req, res) => {
  try {
    const q = normalizeQ(req.query.q);
    if (!q) return res.status(400).json({ error: "missing query", message: "q is required" });

    const cacheKey = `q:${q.toLowerCase()}`;
    const cached = getCache(cacheKey);
    if (cached) return res.json({ ...cached, q });

    // Call python ytmusicapi lookup
    const result = await runYtMusicLookup(q);

    // Expected shape from python: { videoId, title, channelTitle }
    const payload = {
      videoId: result?.videoId || null,
      title: result?.title || null,
      channelTitle: result?.channelTitle || null,
    };

    setCache(cacheKey, payload);

    res.json({ ...payload, q });
  } catch (e) {
    console.error("YTMUSIC SEARCH ERROR:", e);
    res.status(500).json({ error: "youtube search failed", message: e?.message || String(e) });
  }
});

export default router;