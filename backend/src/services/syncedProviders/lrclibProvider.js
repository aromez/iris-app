const GET_URL = "https://lrclib.net/api/get";
const SEARCH_URL = "https://lrclib.net/api/search";

async function fetchJson(url) {
  const r = await fetch(url, { headers: { "User-Agent": "music-web-app/1.0" } });
  if (!r.ok) return null;
  return await r.json().catch(() => null);
}

export async function fetchFromLRCLIB({ artist, title, durationMs }) {
  // 1) try exact-ish GET
  {
    const params = new URLSearchParams({
      artist_name: artist,
      track_name: title,
    });
    if (durationMs && Number.isFinite(durationMs)) params.set("duration", String(Math.floor(durationMs)));

    const data = await fetchJson(`${GET_URL}?${params.toString()}`);
    const lrc = data?.syncedLyrics || data?.synced_lyrics || null;
    if (lrc) return { provider: "lrclib", lrc };
  }

  // 2) fallback SEARCH (pick best match with syncedLyrics)
  {
    const q = `${artist} ${title}`.trim();
    const params = new URLSearchParams({ q });
    const arr = await fetchJson(`${SEARCH_URL}?${params.toString()}`);

    if (Array.isArray(arr)) {
      // pick first item that has synced lyrics
      const hit =
        arr.find((x) => x?.syncedLyrics || x?.synced_lyrics) ||
        arr[0];

      const lrc = hit?.syncedLyrics || hit?.synced_lyrics || null;
      if (lrc) return { provider: "lrclib", lrc };
    }
  }

  return { provider: "lrclib", lrc: null };
}