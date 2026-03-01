import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import TrackCard from "../components/TrackCard";
import PlaylistCard from "../components/PlaylistCard";
import { spotifySearch } from "../services/api";

export default function Search() {
  const navigate = useNavigate();

  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [tracks, setTracks] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [artists, setArtists] = useState([]);

  const canSearch = q.trim().length > 0;

  async function runSearch() {
    const query = q.trim();
    if (!query) return;

    setLoading(true);
    setErr("");
    try {
      const data = await spotifySearch(query, 12);
      setTracks(data?.tracks || []);
      setAlbums(data?.albums || []);
      setArtists(data?.artists || []);
    } catch (e) {
      setErr(e?.message || String(e));
      setTracks([]);
      setAlbums([]);
      setArtists([]);
    } finally {
      setLoading(false);
    }
  }

  // Optional: search on Enter
  const onKeyDown = (e) => {
    if (e.key === "Enter") runSearch();
  };

  const openArtist = (id) => navigate(`/artist/${id}`);
  const openAlbum = (id) => navigate(`/album/${id}`);

  const counts = useMemo(
    () => ({
      tracks: tracks.length,
      albums: albums.length,
      artists: artists.length,
    }),
    [tracks, albums, artists]
  );

  return (
    <div className="main">
      <Navbar />

      <div className="content">
        <div className="section">
          <div className="section-head">
            <h2>Search</h2>
            <span className="badge">
              {loading ? "Loading..." : `${counts.tracks + counts.albums + counts.artists} results`}
            </span>
          </div>

          <div className="glass" style={{ padding: 14 }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <input
                className="search-input"
                placeholder="Type song, album or artist..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={onKeyDown}
                style={{ flex: 1 }}
              />

              <button
                className="btn"
                onClick={runSearch}
                disabled={!canSearch || loading}
                title={!canSearch ? "Type something first" : "Search"}
              >
                Go
              </button>
            </div>

            {err ? (
              <div className="glass" style={{ marginTop: 12, padding: 12, color: "tomato" }}>
                {err}
              </div>
            ) : null}

            {!loading && !err && !tracks.length && !albums.length && !artists.length ? (
              <div style={{ marginTop: 12, color: "var(--muted)" }}>
                No results. Try a song title, album name, or artist name.
              </div>
            ) : null}
          </div>
        </div>

        {/* SONGS */}
        <div className="section">
          <div className="section-head">
            <h2>Songs</h2>
            <span className="badge">{tracks.length}</span>
          </div>

          <div className="row">
            {tracks.map((t) => (
              <TrackCard key={t.id} track={t} queue={tracks} />
            ))}
          </div>
        </div>

        {/* ALBUMS */}
        <div className="section">
          <div className="section-head">
            <h2>Albums</h2>
            <span className="badge">{albums.length}</span>
          </div>

          <div className="grid">
            {albums.map((al) => (
              <div key={al.id} onClick={() => openAlbum(al.id)} style={{ cursor: "pointer" }}>
                <PlaylistCard
                  id={al.id}
                  title={al.name}
                  subtitle={al.artists?.[0]?.name || "Album"}
                  cover={al.images?.[0]?.url || "/images/cover-1.jpg"}
                />
              </div>
            ))}
          </div>
        </div>

        {/* ARTISTS */}
        <div className="section">
          <div className="section-head">
            <h2>Artists</h2>
            <span className="badge">{artists.length}</span>
          </div>

          <div className="row">
            {artists.map((a) => (
              <div
                key={a.id}
                className="artist glass"
                role="button"
                tabIndex={0}
                onClick={() => openArtist(a.id)}
                onKeyDown={(e) => e.key === "Enter" && openArtist(a.id)}
                style={{ cursor: "pointer" }}
              >
                <div
                  className="avatar"
                  style={{
                    backgroundImage: `url(${a.images?.[0]?.url || "/images/artist-1.jpg"})`,
                  }}
                />
                <div className="title">{a.name}</div>
                <div className="meta">
                  Artist • Fans {a.popularity ?? "-"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}