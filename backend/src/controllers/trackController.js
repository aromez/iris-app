// backend/src/controllers/trackController.js
import fetch from "node-fetch";
export async function listTracks(req, res) {
  try {
    const q = (req.query.query || "").trim();
    if (!q) return res.json([]);

    const url = `https://api.deezer.com/search?q=${encodeURIComponent(q)}`;

    const r = await fetch(url);
    if (!r.ok) {
      throw new Error(`Deezer failed: ${r.status}`);
    }

    const data = await r.json();

    const results = (data.data || []).map(item => ({
      id: item.id,
      title: item.title,
      artist: item.artist?.name,
      album: item.album?.title,
      cover: item.album?.cover_medium,
      preview: item.preview
    }));

    res.json(results);
  } catch (err) {
    console.error("TRACK SEARCH ERROR:", err);
    res.status(500).json({ error: "track search failed" });
  }
}