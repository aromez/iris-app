import fetch from "node-fetch";

export async function getLyrics(req, res) {
  const title = (req.query.title || "").trim();
  const artist = (req.query.artist || "").trim();
  if (!title || !artist) return res.status(400).json({ type: "none", lines: [] });

  // LRCLIB search endpoint
  // Example: https://lrclib.net/api/search?track_name=...&artist_name=...
  const url = new URL("https://lrclib.net/api/search");
  url.searchParams.set("track_name", title);
  url.searchParams.set("artist_name", artist);

  const r = await fetch(url.toString());
  if (!r.ok) return res.json({ type: "none", lines: [] });

  const arr = await r.json();
  if (!Array.isArray(arr) || arr.length === 0) return res.json({ type: "none", lines: [] });

  // pick first best match
  const best = arr[0];

  // LRCLIB commonly returns:
  // - syncedLyrics (LRC) or
  // - plainLyrics (text)
  if (best.syncedLyrics) {
    return res.json({ type: "lrc", lrc: best.syncedLyrics });
  }
  if (best.plainLyrics) {
    return res.json({ type: "plain", lines: best.plainLyrics.split("\n") });
  }
  return res.json({ type: "none", lines: [] });
}