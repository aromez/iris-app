// frontend/src/services/api.js

/**
 * ✅ Backend base
 * - Ukiweka Vite proxy (/api -> http://localhost:5000), tumia relative "/api"
 * - Bila proxy, itatumia http://localhost:5000/api
 *
 * Unaweza kubadili kwa kuweka VITE_BACKEND kwenye .env ya frontend:
 *   VITE_BACKEND=http://localhost:5000/api
 */
const BACKEND =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_BACKEND) ||
  "/api";

// ✅ optional debug: set VITE_API_DEBUG=true
const API_DEBUG =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_DEBUG) === "true";

// helper: safe parse
async function readBody(res) {
  const text = await res.text().catch(() => "");
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text; // raw string if not JSON
  }
}

// helper: build full url
function urlFor(path) {
  const base = BACKEND.endsWith("/") ? BACKEND.slice(0, -1) : BACKEND;
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}

// helper: request with timeout + better errors
async function request(path, options = {}) {
  const url = urlFor(path);

  const timeoutMs = options.timeoutMs ?? 30000;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (API_DEBUG) console.log("[API] ->", options.method || "GET", url);

    const r = await fetch(url, {
      method: options.method || "GET",
      headers: {
        ...(options.headers || {}),
      },
      body: options.body,
      signal: controller.signal,
    });

    const body = await readBody(r);

    if (API_DEBUG) console.log("[API] <-", r.status, url, body);

    if (!r.ok) {
      const msg =
        (body && typeof body === "object" && (body.message || body.error)) ||
        (typeof body === "string" ? body : "") ||
        "Request failed";

      throw new Error(`${path} failed (${r.status}): ${msg}`);
    }

    return body;
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new Error(`${path} failed (timeout ${timeoutMs}ms)`);
    }
    throw err;
  } finally {
    clearTimeout(t);
  }
}

/* =========================================
   ✅ SPOTIFY routes (backend maps to Deezer)
========================================= */

export function spotifyTopPlaylist() {
  return request("/spotify/top-playlist");
}

export function spotifyNewReleases(country = "US", limit = 12) {
  return request(
    `/spotify/new-releases?country=${encodeURIComponent(country)}&limit=${limit}`
  );
}

export function spotifyArtist(id) {
  return request(`/spotify/artist/${encodeURIComponent(id)}`);
}

export function spotifyArtistTopTracks(id, limit = 10) {
  return request(
    `/spotify/artist/${encodeURIComponent(id)}/top-tracks?limit=${limit}`
  );
}

export function spotifyArtistAlbums(id, limit = 12) {
  return request(
    `/spotify/artist/${encodeURIComponent(id)}/albums?limit=${limit}`
  );
}

export function spotifyAlbum(id) {
  return request(`/spotify/album/${encodeURIComponent(id)}`);
}

export function spotifyAlbumTracks(id) {
  return request(`/spotify/album/${encodeURIComponent(id)}/tracks`);
}

/* =========================================
   ✅ SEARCH (tracks + albums + artists)
========================================= */

export function spotifySearch(q = "", limit = 12) {
  return request(`/spotify/search?q=${encodeURIComponent(q)}&limit=${limit}`);
}

/* =========================================
   ✅ RANDOM WORLDWIDE MIX
========================================= */

export function spotifyRandomWorld(countries = 4, perCountry = 8) {
  return request(
    `/spotify/random-world?countries=${countries}&perCountry=${perCountry}`
  );
}

/* =========================================
   ✅ TRENDING (country-based)
   Backend: GET /api/spotify/trending?country=TZ&limit=24
========================================= */
export function spotifyTrending(country = "TZ", limit = 24) {
  return request(
    `/spotify/trending?country=${encodeURIComponent(country)}&limit=${limit}`
  );
}

/* =========================================
   ✅ YOUTUBE (full song playback)
========================================= */

export function youtubeSearch(q = "") {
  return request(`/youtube/search?q=${encodeURIComponent(q)}`);
}

export function youtubeSearchTrack(artist = "", title = "") {
  const query = `${artist} ${title}`.trim();
  return youtubeSearch(query);
}

/* =========================================
   ✅ PLAYLISTS (DB backed)
========================================= */

export function listPlaylists() {
  return request("/playlists");
}

export function createPlaylist(name) {
  return request("/playlists", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
}

export function getPlaylist(id) {
  return request(`/playlists/${encodeURIComponent(id)}`);
}

export function addTrackToPlaylist(playlistId, track) {
  return request(`/playlists/${encodeURIComponent(playlistId)}/tracks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ track }),
  });
}

export function removeTrackFromPlaylist(playlistId, trackId) {
  return request(
    `/playlists/${encodeURIComponent(playlistId)}/tracks/${encodeURIComponent(
      trackId
    )}`,
    { method: "DELETE" }
  );
}

/* =========================================
   ✅ LYRICS (plain / unsynced)
   Backend: GET /api/spotify/lyrics?artist=...&title=...
========================================= */

export const fetchLyrics = (artist, title) =>
  request(
    `/spotify/lyrics?artist=${encodeURIComponent(
      artist
    )}&title=${encodeURIComponent(title)}`
  );

/* =========================================
   ✅ SYNCED LYRICS (LRC) - NO KEYS
   Backend: GET /api/lyrics/synced?artist=...&title=...&durationMs=...
========================================= */

export function fetchSyncedLyrics(artist = "", title = "", durationMs) {
  const base =
    `/lyrics/synced?artist=${encodeURIComponent(artist)}&title=${encodeURIComponent(title)}`;
  const extra = durationMs ? `&durationMs=${encodeURIComponent(durationMs)}` : "";
  return request(base + extra);
}

/* =========================================
   ✅ FALLBACK exports (avoid UI crashes)
========================================= */

export async function fetchTracks(_query = "") {
  return [];
}

export function streamUrl(track) {
  return track?.preview_url || null;
}