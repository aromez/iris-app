import express from "express";
import { getSyncedLyrics } from "../services/syncedLyricsService.js";

const router = express.Router();

// GET /api/lyrics/synced?artist=...&title=...&durationMs=...
router.get("/synced", async (req, res) => {
  try {
    const artist = String(req.query.artist || "").trim();
    const title = String(req.query.title || "").trim();
    const durationMs = req.query.durationMs ? Number(req.query.durationMs) : undefined;

    if (!artist || !title) {
      return res.status(400).json({ error: "missing params", message: "artist and title are required" });
    }

    const result = await getSyncedLyrics({ artist, title, durationMs });
    res.json({ ok: true, ...result });
  } catch (e) {
    console.error("SYNCED LYRICS ERROR:", e);
    res.status(500).json({ ok: false, error: "synced lyrics failed", message: e?.message || String(e) });
  }
});

export default router;