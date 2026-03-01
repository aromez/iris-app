// backend/src/routes/youtube.js
import express from "express";

const router = express.Router();

const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const YT_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search";

function mustEnv(name, value) {
  if (!value) throw new Error(`Missing env: ${name}`);
}

router.get("/search", async (req, res) => {
  try {
    mustEnv("YOUTUBE_API_KEY", YOUTUBE_API_KEY);

    const q = String(req.query.q || "").trim();
    if (!q) return res.status(400).json({ error: "missing query", message: "q is required" });

    const spotifyFetch = req.app.locals.spotifyFetch;

    const params = new URLSearchParams({
      key: YOUTUBE_API_KEY,
      part: "snippet",
      type: "video",
      maxResults: "1",
      q,
      // music bias (not perfect but helps)
      videoCategoryId: "10",
      safeSearch: "none",
    });

    const url = `${YT_SEARCH_URL}?${params.toString()}`;

    const r = await spotifyFetch(url, { method: "GET" });
    const text = await r.text().catch(() => "");
    if (!r.ok) throw new Error(`YouTube search failed (${r.status}): ${text}`);

    const data = JSON.parse(text);
    const item = data?.items?.[0];

    const videoId = item?.id?.videoId || null;
    const title = item?.snippet?.title || null;
    const channelTitle = item?.snippet?.channelTitle || null;

    if (!videoId) {
      return res.json({ videoId: null, title: null, channelTitle: null, q });
    }

    res.json({ videoId, title, channelTitle, q });
  } catch (e) {
    console.error("YOUTUBE SEARCH ERROR:", e);
    res.status(500).json({ error: "youtube search failed", message: e?.message || String(e) });
  }
});

export default router;