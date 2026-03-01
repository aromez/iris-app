import { tracks } from "../config/db.js";

export function listTracks(req, res) {
  const q = (req.query.query || "").toLowerCase().trim();
  if (!q) return res.json(tracks);

  const filtered = tracks.filter(t =>
    t.title.toLowerCase().includes(q) ||
    t.artist.toLowerCase().includes(q)
  );

  res.json(filtered);
}