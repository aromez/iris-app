import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import TrackCard from "../components/TrackCard";
import GenreTabs from "../components/GenreTabs";
import { spotifySearch, spotifyTopPlaylist } from "../services/api";

const GENRE_META = {
  trending: { title: "Trending" },
  bongo: { title: "Bongo Flava" },
  hiphop: { title: "Hip-Hop" },
  rnb: { title: "R&B" },
  afrobeats: { title: "Afrobeats" },
  amapiano: { title: "Amapiano" },
  gospel: { title: "Gospel" },
  edm: { title: "EDM / Dance" },
};

/**
 * ✅ ARTIST POOLS (samples)
 * NOTE: Hizi ni “samples” tu. Unaweza kuongeza/kuondoa wasanii muda wowote.
 */
const ARTIST_POOLS = {
  bongo: [
    "Diamond Platnumz",
    "Marioo",
    "Alikiba",
    "Mbosso",
    "Zuchu",
    "Young Lunya",
  ],

  hiphop: [
    "Drake",
    "Kendrick Lamar",
    "J. Cole",
    "Travis Scott",
    "Future",
    "Lil Baby",
    "Nicki Minaj",
    "21 Savage",
  ],

  rnb: [
    "The Weeknd",
    "SZA",
    "Chris Brown",
    "Brent Faiyaz",
    "Summer Walker",
    "H.E.R.",
    "PARTYNEXTDOOR",
    "Giveon",
  ],

  afrobeats: [
    "Burna Boy",
    "Wizkid",
    "Davido",
    "Rema",
    "Tems",
    "Ayra Starr",
    "Asake",
    "Omah Lay",
  ],

  amapiano: [
    "Kabza De Small",
    "DJ Maphorisa",
    "Focalistic",
    "Young Stunna",
    "Sha Sha",
    "Major League DJz",
    "Tyler ICU",
    "Uncle Waffles",
  ],

  gospel: [
    "Kirk Franklin",
    "CeCe Winans",
    "Sinach",
    "Nathaniel Bassey",
    "Hillsong Worship",
    "Elevation Worship",
    "Don Moen",
    "Tasha Cobbs Leonard",
  ],

  edm: [
    "Calvin Harris",
    "David Guetta",
    "Martin Garrix",
    "Alan Walker",
    "Tiesto",
    "Avicii",
    "Lost Frequencies",
    "Marshmello",
  ],

  // Trending: unaweza kuacha topPlaylist, au tumie pool pia.
  // Hapa tutaacha topPlaylist as default for trending.
  trending: [],
};

// normalize track shape (same style as Home)
function normalizeTracks(raw = []) {
  return raw
    .filter(Boolean)
    .map((t) => ({
      id: String(t.id),
      title: t.title || t.name,
      artist: t.artist || t.artists?.[0]?.name || "Unknown",
      artistId: t.artistId || t.artists?.[0]?.id || t.raw?.artist?.id,
      cover_url:
        t.cover_url ||
        t.album?.images?.[0]?.url ||
        t.album?.cover ||
        t.cover ||
        "",
      albumId: t.albumId || t.album?.id,
      preview_url: t.preview_url || t.preview || null,
      raw: t.raw || t,
    }));
}

// shuffle helper
function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// unique by track id
function uniqueById(list) {
  const out = [];
  const seen = new Set();
  for (const t of list) {
    const id = String(t?.id || "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(t);
  }
  return out;
}

export default function Genre() {
  const { name } = useParams();
  const meta = GENRE_META[name] || { title: "Genre" };

  const [tracks, setTracks] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  // forces refresh / re-randomize
  const [seed, setSeed] = useState(0);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setLoading(true);
        setErr("");
        setTracks([]);

        // ✅ Trending tab: use top playlist (stable)
        if (name === "trending") {
          const pl = await spotifyTopPlaylist();
          const rawTracks =
            Array.isArray(pl?.tracks)
              ? pl.tracks
              : pl?.tracks?.items?.map((x) => x?.track).filter(Boolean) || [];
          const norm = normalizeTracks(rawTracks);
          const final = uniqueById(shuffleArray(norm)).slice(0, 24);

          if (!alive) return;
          setTracks(final);
          return;
        }

        // ✅ For every other tab: use artist sample pool
        const pool = ARTIST_POOLS[name] || [];
        if (!pool.length) {
          if (!alive) return;
          setTracks([]);
          return;
        }

        // pick random artists (4). unaweza kuongeza hadi 5/6 ukiitaka.
        const picks = shuffleArray(pool).slice(0, 4);

        // fetch tracks for each artist
        const responses = await Promise.all(
          picks.map((artist) => spotifySearch(artist, 20).catch(() => null))
        );

        const allRaw = responses
          .flatMap((r) =>
            Array.isArray(r?.tracks)
              ? r.tracks
              : r?.tracks?.items?.map((x) => x?.track).filter(Boolean) || []
          )
          .filter(Boolean);

        const norm = normalizeTracks(allRaw);
        const final = uniqueById(shuffleArray(norm)).slice(0, 24);

        if (!alive) return;
        setTracks(final);
      } catch (e) {
        if (!alive) return;
        setErr(e?.message || String(e));
        setTracks([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [name, seed]);

  // ✅ auto-change every 60 seconds for ALL tabs (except optional)
  useEffect(() => {
    const t = setInterval(() => setSeed((s) => s + 1), 60_000);
    return () => clearInterval(t);
  }, [name]);

  const badge = useMemo(
    () => (loading ? "Loading..." : `${tracks.length} tracks`),
    [loading, tracks.length]
  );

  return (
    <div className="main">
      <Navbar />

      <div className="content">
        <GenreTabs />
        <div style={{ height: 12 }} />

        <div className="glass" style={{ padding: 16 }}>
          <div className="section-head">
            <h2 style={{ margin: 0 }}>{meta.title}</h2>
            <span className="badge">{badge}</span>
          </div>

          {/* ✅ Refresh mix button */}
          <div style={{ marginTop: 10, display: "flex", gap: 8, alignItems: "center" }}>
            <button className="btn" onClick={() => setSeed((s) => s + 1)} disabled={loading}>
              Refresh mix
            </button>
            <div style={{ color: "var(--muted)", fontSize: 12 }}>
              Auto-updates every 60s
            </div>
          </div>

          {err ? <div style={{ color: "tomato", marginTop: 10 }}>{err}</div> : null}

          {loading ? (
            <div style={{ color: "var(--muted)", marginTop: 10 }}>Loading tracks…</div>
          ) : tracks.length === 0 ? (
            <div style={{ color: "var(--muted)", marginTop: 10 }}>No results.</div>
          ) : (
            <div className="row" style={{ marginTop: 8 }}>
              {tracks.map((t) => (
                <TrackCard key={t.id} track={t} queue={tracks} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}