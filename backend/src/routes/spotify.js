import express from "express";

const router = express.Router();

const DEEZER_API = "https://api.deezer.com";

/**
 * ✅ In-memory cache for Deezer /chart (reduces timeouts)
 */
let chartCache = null;
let chartCacheAt = 0;
const CHART_TTL_MS = 60_000; // 60 seconds

async function deezerGET(spotifyFetch, path) {
  const url = `${DEEZER_API}${path}`;
  const r = await spotifyFetch(url, { method: "GET" });

  const text = await r.text().catch(() => "");
  if (!r.ok) throw new Error(`Deezer GET failed (${r.status}): ${text}`);

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Deezer returned non-JSON: ${text.slice(0, 200)}`);
  }
}

async function getChart(spotifyFetch) {
  const now = Date.now();
  if (chartCache && now - chartCacheAt < CHART_TTL_MS) return chartCache;

  const data = await deezerGET(spotifyFetch, "/chart");
  chartCache = data;
  chartCacheAt = now;
  return data;
}

function toSpotifyLikeTrackFromDeezerTrack(t) {
  return {
    id: String(t.id),
    name: t.title,
    preview_url: t.preview || null,
    duration_ms: (t.duration || 0) * 1000,
    artists: [
      {
        id: String(t.artist?.id || ""),
        name: t.artist?.name || "Unknown",
      },
    ],
    album: {
      id: String(t.album?.id || ""),
      name: t.album?.title || "",
      images: [
        { url: t.album?.cover_xl || "" },
        { url: t.album?.cover_big || "" },
        { url: t.album?.cover_medium || "" },
        { url: t.album?.cover_small || "" },
      ].filter((x) => x.url),
    },
  };
}

function toSpotifyLikeAlbumFromDeezerAlbum(a) {
  return {
    id: String(a.id),
    name: a.title,
    release_date: a.release_date || null,
    total_tracks: a.nb_tracks || null,
    artists: [
      { id: String(a.artist?.id || ""), name: a.artist?.name || "Unknown" },
    ],
    images: [
      { url: a.cover_xl || "" },
      { url: a.cover_big || "" },
      { url: a.cover_medium || "" },
      { url: a.cover_small || "" },
    ].filter((x) => x.url),
  };
}

/**
 * ✅ Debug endpoint
 */
router.get("/debug/ping", async (req, res) => {
  try {
    const spotifyFetch = req.app.locals.spotifyFetch;
    const chart = await getChart(spotifyFetch);

    res.json({
      ok: true,
      cachedAgeMs: chartCacheAt ? Date.now() - chartCacheAt : null,
      counts: {
        tracks: chart?.tracks?.data?.length || 0,
        albums: chart?.albums?.data?.length || 0,
        artists: chart?.artists?.data?.length || 0,
      },
    });
  } catch (e) {
    res.status(500).json({ ok: false, message: e?.message || String(e) });
  }
});

/**
 * ✅ IMPORTANT: Route order matters
 * Put /artist/:id/top-tracks and /artist/:id/albums BEFORE /artist/:id
 */

/**
 * ✅ Artist Top Tracks
 * GET /api/spotify/artist/:id/top-tracks?limit=10
 */
router.get("/artist/:id/top-tracks", async (req, res) => {
  try {
    const spotifyFetch = req.app.locals.spotifyFetch;
    const id = req.params.id;

    const limit = Math.max(1, Math.min(50, Number(req.query.limit || 10)));

    const data = await deezerGET(
      spotifyFetch,
      `/artist/${encodeURIComponent(id)}/top?limit=${limit}`
    );

    const tracks = (data?.data || []).map((t) =>
      toSpotifyLikeTrackFromDeezerTrack(t)
    );

    res.json({ id, tracks });
  } catch (e) {
    console.error("ARTIST TOP TRACKS ERROR:", e);
    res
      .status(500)
      .json({ error: "artist top tracks failed", message: e?.message || String(e) });
  }
});

/**
 * ✅ Artist Albums
 * GET /api/spotify/artist/:id/albums?limit=12
 */
router.get("/artist/:id/albums", async (req, res) => {
  try {
    const spotifyFetch = req.app.locals.spotifyFetch;
    const id = req.params.id;

    const limit = Math.max(1, Math.min(50, Number(req.query.limit || 12)));

    const data = await deezerGET(
      spotifyFetch,
      `/artist/${encodeURIComponent(id)}/albums?limit=${limit}`
    );

    const albums = (data?.data || []).map((a) =>
      toSpotifyLikeAlbumFromDeezerAlbum(a)
    );

    res.json({ id, albums });
  } catch (e) {
    console.error("ARTIST ALBUMS ERROR:", e);
    res
      .status(500)
      .json({ error: "artist albums failed", message: e?.message || String(e) });
  }
});

/**
 * ✅ Artist Details
 * GET /api/spotify/artist/:id
 */
router.get("/artist/:id", async (req, res) => {
  try {
    const spotifyFetch = req.app.locals.spotifyFetch;
    const id = req.params.id;

    const artist = await deezerGET(
      spotifyFetch,
      `/artist/${encodeURIComponent(id)}`
    );

    // shape to match UI usage
    res.json({
      id: String(artist.id),
      name: artist.name,
      popularity: artist.nb_fan || null,
      genres: [],
      images: [
        { url: artist.picture_xl || "" },
        { url: artist.picture_big || "" },
        { url: artist.picture_medium || "" },
        { url: artist.picture_small || "" },
      ].filter((x) => x.url),
      raw: artist,
    });
  } catch (e) {
    console.error("ARTIST ERROR:", e);
    res
      .status(500)
      .json({ error: "artist fetch failed", message: e?.message || String(e) });
  }
});

/**
 * ✅ Top Charts (kept route name: top-playlist)
 * GET /api/spotify/top-playlist
 * Home.jsx expects: pl.tracks.items -> each item has { track }
 */
router.get("/top-playlist", async (req, res) => {
  try {
    const spotifyFetch = req.app.locals.spotifyFetch;

    const chart = await getChart(spotifyFetch);
    const tracks = chart?.tracks?.data || [];

    const items = tracks.slice(0, 50).map((t) => ({
      track: toSpotifyLikeTrackFromDeezerTrack(t),
    }));

    res.json({
      id: "deezer-chart",
      name: "Deezer Top Chart",
      description: "Top tracks from Deezer chart",
      images: [],
      tracks: { items },
    });
  } catch (e) {
    console.error("TOP PLAYLIST ERROR:", e);
    res.status(500).json({ error: "top playlist failed", message: e?.message || String(e) });
  }
});

/**
 * ✅ Albums (kept route name: new-releases)
 * GET /api/spotify/new-releases?limit=12
 * Home.jsx expects: nr.albums.items
 *
 * We return chart albums + fill from unique albums in chart tracks (to always hit limit)
 */
router.get("/new-releases", async (req, res) => {
  try {
    const spotifyFetch = req.app.locals.spotifyFetch;

    const limit = Math.max(1, Math.min(50, Number(req.query.limit || 12)));
    const chart = await getChart(spotifyFetch);

    const chartAlbums = (chart?.albums?.data || []).map((a) =>
      toSpotifyLikeAlbumFromDeezerAlbum(a)
    );

    // Fill from track albums if needed
    const trackAlbumsRaw = (chart?.tracks?.data || [])
      .map((t) => t?.album)
      .filter(Boolean);

    const trackAlbums = trackAlbumsRaw.map((a) =>
      toSpotifyLikeAlbumFromDeezerAlbum({
        id: a.id,
        title: a.title,
        cover_xl: a.cover_xl,
        cover_big: a.cover_big,
        cover_medium: a.cover_medium,
        cover_small: a.cover_small,
        artist: { id: "", name: "" },
      })
    );

    const seen = new Set();
    const merged = [];

    for (const a of [...chartAlbums, ...trackAlbums]) {
      if (!a?.id) continue;
      if (seen.has(a.id)) continue;
      seen.add(a.id);
      merged.push(a);
      if (merged.length >= limit) break;
    }

    res.json({
      country: req.query.country || "US",
      albums: { items: merged },
    });
  } catch (e) {
    console.error("NEW RELEASES ERROR:", e);
    res.status(500).json({ error: "new releases failed", message: e?.message || String(e) });
  }
});
/**
 * ✅ Album Details
 * GET /api/spotify/album/:id
 */
router.get("/album/:id", async (req, res) => {
  try {
    const spotifyFetch = req.app.locals.spotifyFetch;
    const id = req.params.id;

    const album = await deezerGET(
      spotifyFetch,
      `/album/${encodeURIComponent(id)}`
    );

    // Shape to match UI (similar to Spotify album object)
    res.json({
      id: String(album.id),
      name: album.title,
      release_date: album.release_date || null,
      total_tracks: album.nb_tracks || null,
      duration_ms: (album.duration || 0) * 1000,
      label: album.label || null,
      artists: [
        {
          id: String(album.artist?.id || ""),
          name: album.artist?.name || "Unknown",
        },
      ],
      images: [
        { url: album.cover_xl || "" },
        { url: album.cover_big || "" },
        { url: album.cover_medium || "" },
        { url: album.cover_small || "" },
      ].filter((x) => x.url),
      raw: album,
    });
  } catch (e) {
    console.error("ALBUM ERROR:", e);
    res.status(500).json({ error: "album fetch failed", message: e?.message || String(e) });
  }
});

/**
 * ✅ Album Tracks
 * GET /api/spotify/album/:id/tracks
 */
router.get("/album/:id/tracks", async (req, res) => {
  try {
    const spotifyFetch = req.app.locals.spotifyFetch;
    const id = req.params.id;

    const album = await deezerGET(
      spotifyFetch,
      `/album/${encodeURIComponent(id)}`
    );

    const tracks = (album?.tracks?.data || []).map((t) => ({
      id: String(t.id),
      name: t.title,
      preview_url: t.preview || null,
      duration_ms: (t.duration || 0) * 1000,
      artists: [
        { id: String(t.artist?.id || ""), name: t.artist?.name || "Unknown" },
      ],
      album: {
        id: String(album.id),
        name: album.title,
        images: [
          { url: album.cover_xl || "" },
          { url: album.cover_big || "" },
          { url: album.cover_medium || "" },
          { url: album.cover_small || "" },
        ].filter((x) => x.url),
      },
    }));

    res.json({
      id: String(album.id),
      name: album.title,
      artistId: String(album.artist?.id || ""),
      tracks,
    });
  } catch (e) {
    console.error("ALBUM TRACKS ERROR:", e);
    res.status(500).json({ error: "album tracks failed", message: e?.message || String(e) });
  }
});
// ✅ Lyrics endpoint
router.get("/lyrics", async (req, res) => {
  try {
    const spotifyFetch = req.app.locals.spotifyFetch;
    const artist = req.query.artist;
    const title = req.query.title;

    if (!artist || !title) {
      return res.status(400).json({ error: "Missing artist or title" });
    }

    const url = `https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`;

    const r = await spotifyFetch(url);
    const text = await r.text();

    if (!r.ok) {
      return res.status(404).json({ error: "Lyrics not found" });
    }

    const data = JSON.parse(text);

    res.json({
      lyrics: data.lyrics || "",
    });
  } catch (e) {
    res.status(500).json({ error: "lyrics fetch failed", message: e?.message || String(e) });
  }
});
// ✅ SEARCH (Deezer) - tracks + albums + artists
router.get("/search", async (req, res) => {
  try {
    const spotifyFetch = req.app.locals.spotifyFetch;
    const q = String(req.query.q || "").trim();
    const limit = Math.min(25, Math.max(1, Number(req.query.limit || 12)));

    if (!q) return res.status(400).json({ error: "Missing q" });

    // Deezer endpoints
    const base = "https://api.deezer.com";

    const [tRes, aRes, arRes] = await Promise.all([
      spotifyFetch(`${base}/search?q=${encodeURIComponent(q)}&limit=${limit}`),
      spotifyFetch(`${base}/search/album?q=${encodeURIComponent(q)}&limit=${limit}`),
      spotifyFetch(`${base}/search/artist?q=${encodeURIComponent(q)}&limit=${limit}`),
    ]);

    const [tText, aText, arText] = await Promise.all([
      tRes.text().catch(() => ""),
      aRes.text().catch(() => ""),
      arRes.text().catch(() => ""),
    ]);

    const tracksRaw = tText ? JSON.parse(tText) : { data: [] };
    const albumsRaw = aText ? JSON.parse(aText) : { data: [] };
    const artistsRaw = arText ? JSON.parse(arText) : { data: [] };

    // Normalize (frontend tayari inaelewa cover_url/title/artist)
    const tracks = (tracksRaw.data || []).map((t) => ({
      id: String(t.id),
      title: t.title,
      artist: t.artist?.name || "Unknown",
      artistId: t.artist?.id ? String(t.artist.id) : null,
      albumId: t.album?.id ? String(t.album.id) : null,
      cover_url: t.album?.cover_xl || t.album?.cover_big || t.album?.cover_medium || t.album?.cover || "",
      duration: t.duration || 0,
      preview_url: t.preview || null,
      raw: t,
    }));

    const albums = (albumsRaw.data || []).map((a) => ({
      id: String(a.id),
      name: a.title,
      artists: a.artist ? [{ id: String(a.artist.id), name: a.artist.name }] : [],
      images: [
        { url: a.cover_xl || a.cover_big || a.cover_medium || a.cover || "" },
      ],
      raw: a,
    }));

    const artists = (artistsRaw.data || []).map((a) => ({
      id: String(a.id),
      name: a.name,
      popularity: a.nb_fan || null,
      images: [{ url: a.picture_xl || a.picture_big || a.picture_medium || a.picture || "" }],
      raw: a,
    }));

    res.json({ q, tracks, albums, artists });
  } catch (e) {
    console.error("SEARCH ERROR:", e);
    res.status(500).json({ error: "search failed", message: e?.message || String(e) });
  }
});
// ✅ Random worldwide mix (Deezer)
router.get("/random-world", async (req, res) => {
  try {
    const spotifyFetch = req.app.locals.spotifyFetch;

    const countries = [
      { id: 54, code: "AR", name: "Argentina" },
      { id: 73, code: "BR", name: "Brazil" },
      { id: 169, code: "FR", name: "France" },
      { id: 113, code: "DE", name: "Germany" },
      { id: 94, code: "IN", name: "India" },
      { id: 116, code: "IT", name: "Italy" },
      { id: 136, code: "MX", name: "Mexico" },
      { id: 174, code: "NG", name: "Nigeria" },
      { id: 105, code: "ZA", name: "South Africa" },
      { id: 232, code: "GB", name: "UK" },
      { id: 235, code: "US", name: "USA" },
    ];

    const takeCountries = Math.min(6, Math.max(2, Number(req.query.countries || 4)));
    const perCountry = Math.min(15, Math.max(5, Number(req.query.perCountry || 8)));

    // pick random countries
    const picked = [...countries].sort(() => Math.random() - 0.5).slice(0, takeCountries);

    const results = await Promise.all(
      picked.map(async (c) => {
        const url = `https://api.deezer.com/chart/${c.id}`;
        const r = await spotifyFetch(url);
        const text = await r.text().catch(() => "");
        if (!r.ok) return { country: c, tracks: [] };

        const data = text ? JSON.parse(text) : {};
        const tracks = (data.tracks?.data || [])
          .slice(0, perCountry)
          .map((t) => ({
            id: String(t.id),
            title: t.title,
            artist: t.artist?.name || "Unknown",
            artistId: t.artist?.id ? String(t.artist.id) : null,
            albumId: t.album?.id ? String(t.album.id) : null,
            cover_url:
              t.album?.cover_xl || t.album?.cover_big || t.album?.cover_medium || t.album?.cover || "",
            duration: t.duration || 0,
            preview_url: t.preview || null,
            country: c.name,
            countryCode: c.code,
            raw: t,
          }));

        return { country: c, tracks };
      })
    );

    // merge + shuffle
    const mixed = results.flatMap((x) => x.tracks).sort(() => Math.random() - 0.5);

    res.json({
      pickedCountries: picked,
      total: mixed.length,
      tracks: mixed,
    });
  } catch (e) {
    console.error("RANDOM WORLD ERROR:", e);
    res.status(500).json({ error: "random world failed", message: e?.message || String(e) });
  }
});

export default router;