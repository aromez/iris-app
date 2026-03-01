import express from "express";

const router = express.Router();

// TODO: hapa ndio utachomeka source yako nyingine.
// Inarudisha audioUrl ya ku-play.
router.get("/resolve", async (req, res) => {
  const artist = (req.query.artist || "").trim();
  const track = (req.query.track || "").trim();
  const isrc = (req.query.isrc || "").trim();

  // 1) Try ISRC match (best)
  // 2) Fallback: artist+track search

  // DEMO: placeholder — replace with your provider lookup
  if (!artist || !track) return res.status(400).json({ error: "artist & track required" });

  // Example response format:
  return res.json({
    ok: true,
    artist,
    track,
    isrc,
    audioUrl: "", // <-- your real URL here
  });
});

export default router;