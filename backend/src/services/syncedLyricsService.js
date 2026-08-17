import { fetchFromLRCLIB } from "./syncedProviders/lrclibProvider.js";

// in-memory cache (no DB, no keys)
const cache = new Map();
const TTL_MS = 10 * 60 * 1000;

function cacheKey({ artist, title }) {
  return `${artist}`.toLowerCase().trim() + "::" + `${title}`.toLowerCase().trim();
}

export async function getSyncedLyrics({ artist, title, durationMs }) {
  const key = cacheKey({ artist, title });
  const now = Date.now();

  const cached = cache.get(key);
  if (cached && now - cached.at < TTL_MS) return cached.value;

  // providers list (bila keys: LRCLIB ndio main)
  const providers = [
    () => fetchFromLRCLIB({ artist, title, durationMs }),
  ];

  for (const fn of providers) {
    try {
      const out = await fn();
      if (out?.lrc) {
        const value = { provider: out.provider || "unknown", lrc: out.lrc };
        cache.set(key, { at: now, value });
        return value;
      }
    } catch (e) {
      console.warn("provider failed:", e?.message || e);
    }
  }

  const value = { provider: null, lrc: null };
  cache.set(key, { at: now, value });
  return value;
}