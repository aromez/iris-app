// backend/src/controllers/trendingController.js
const DEEZER = "https://api.deezer.com";

export async function trending(req, res) {
  try {
    const spotifyFetch = req.app.locals.spotifyFetch;

    const country = String(req.query.country || "TZ").toUpperCase();
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 24)));

    // ✅ IMPORTANT:
    // Deezer chart endpoint expects a numeric id (or 0 = detect by IP),
    // so using "TZ" will NOT work. We'll use /chart/0/tracks for TZ.
    let url = `${DEEZER}/chart/0/tracks`; // country-by-IP
    let mode = "ip-chart";

    // (optional) if user asks GLOBAL
    if (country === "GLOBAL" || country === "WORLD") {
      url = `${DEEZER}/chart/0/tracks`; // Deezer doesn't give a clean "GLOBAL" here; keep it simple
      mode = "ip-chart";
    }

    const r = await spotifyFetch(url, { method: "GET" });
    const data = await r.json();

    const raw = data?.data || [];
    let tracks = raw.slice(0, limit).map((t) => ({
      id: String(t.id),
      title: t.title,
      artist: t.artist?.name || "Unknown",
      artistId: t.artist?.id || null,
      cover_url: t.album?.cover_xl || t.album?.cover_big || t.album?.cover || "",
      albumId: t.album?.id || null,
      preview_url: t.preview || null,
      raw: t,
      countryCode: country,
    }));

    // ✅ OPTIONAL: if country is TZ, bias results toward Bongo/SWA keywords
    if (country === "TZ") {
      const kw = /tanzania|tz|swahili|bongo|singeli|diamond|alikiba|zuchu|harmonize/i;
      const preferred = tracks.filter((t) => kw.test(`${t.title} ${t.artist}`));
      const rest = tracks.filter((t) => !kw.test(`${t.title} ${t.artist}`));
      tracks = [...preferred, ...rest].slice(0, limit);
      mode = "tz-bias";
    }

    res.json({ country, mode, tracks });
  } catch (e) {
    console.error("TRENDING ERROR:", e);
    res.status(500).json({ error: "failed", message: e?.message || String(e) });
  }
}