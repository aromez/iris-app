import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import TrackCard from "../components/TrackCard";
import PlaylistCard from "../components/PlaylistCard";
import {
  spotifyAlbum,
  spotifyAlbumTracks,
  spotifyArtistTopTracks,
} from "../services/api";

const FALLBACK_COVER = "/images/cover-1.jpg";

function msToMinSec(ms) {
  const s = Math.floor((ms || 0) / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export default function Album() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [album, setAlbum] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [moreByArtist, setMoreByArtist] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    async function loadAlbum() {
      setLoading(true);
      setError("");

      try {
        // 1) album details
        const a = await spotifyAlbum(id);

        // 2) album tracks
        const tr = await spotifyAlbumTracks(id);
        const list = tr?.tracks || [];

        // normalize to TrackCard shape
        const normalizedAlbumTracks = list.map((t) => ({
          id: t.id,
          title: t.name,
          artist: t.artists?.[0]?.name || a?.artists?.[0]?.name || "Unknown",
          artistId: t.artists?.[0]?.id || a?.artists?.[0]?.id,
          cover_url: t.album?.images?.[0]?.url || a?.images?.[0]?.url || "",
          albumId: t.album?.id || a?.id,
          preview_url: t.preview_url,
          duration_ms: t.duration_ms,
          raw: t,
        }));

        // 3) more by artist (exclude tracks already in this album)
        const artistId = a?.artists?.[0]?.id || tr?.artistId;
        let more = [];
        if (artistId) {
          const top = await spotifyArtistTopTracks(artistId, 20);
          const topTracks = top?.tracks || [];

          const albumTrackIds = new Set(normalizedAlbumTracks.map((x) => String(x.id)));

          more = topTracks
            .filter((t) => !albumTrackIds.has(String(t.id)))
            .slice(0, 8)
            .map((t) => ({
              id: t.id,
              title: t.name,
              artist: t.artists?.[0]?.name || a?.artists?.[0]?.name || "Unknown",
              artistId: t.artists?.[0]?.id || artistId,
              cover_url: t.album?.images?.[0]?.url || a?.images?.[0]?.url || "",
              albumId: t.album?.id,
              preview_url: t.preview_url,
              duration_ms: t.duration_ms,
              raw: t,
            }));
        }

        if (!alive) return;
        setAlbum(a);
        setTracks(normalizedAlbumTracks);
        setMoreByArtist(more);
        setLoading(false);
      } catch (e) {
        console.error("ALBUM PAGE ERROR:", e);
        const msg = e?.message || String(e);

        if (!alive) return;
        setError(msg);
        setAlbum(null);
        setTracks([]);
        setMoreByArtist([]);
        setLoading(false);
      }
    }

    if (id) loadAlbum();
    return () => {
      alive = false;
    };
  }, [id]);

  const cover = album?.images?.[0]?.url || FALLBACK_COVER;
  const title = album?.name || "Album";
  const artistName = album?.artists?.[0]?.name || "Unknown";
  const artistId = album?.artists?.[0]?.id || null;

  const totalTracks = album?.total_tracks ?? tracks.length;
  const duration = album?.duration_ms ? msToMinSec(album.duration_ms) : "";

  const openArtist = () => {
    if (artistId) navigate(`/artist/${artistId}`);
  };

  // some “album header meta” string
  const metaLine = useMemo(() => {
    const year = album?.release_date ? String(album.release_date).slice(0, 4) : null;
    const bits = [];
    if (artistName) bits.push(artistName);
    if (year) bits.push(year);
    if (totalTracks) bits.push(`${totalTracks} tracks`);
    if (duration) bits.push(duration);
    return bits.join(" • ");
  }, [album, artistName, totalTracks, duration]);

  return (
    <div className="main">
      <Navbar />

      <div className="content">
        {/* HERO (Spotify-like) */}
        <div className="hero glass" style={{ alignItems: "center" }}>
          <div
            className="hero-img"
            style={{
              backgroundImage: `url(${cover})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              borderRadius: 16,
            }}
          />

          <div style={{ position: "relative", flex: 1 }}>
            <div className="sub" style={{ marginBottom: 6 }}>
              Album
            </div>

            <h1 style={{ marginBottom: 8 }}>{title}</h1>

            <div
              className="sub"
              style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}
            >
              <span
                style={{ cursor: artistId ? "pointer" : "default", textDecoration: artistId ? "underline" : "none" }}
                onClick={openArtist}
              >
                {artistName}
              </span>
              <span style={{ opacity: 0.8 }}>{metaLine}</span>
            </div>

            <div style={{ marginTop: 10, fontSize: 13, opacity: 0.9 }}>
              {loading ? "Loading album..." : error ? "Failed to load album." : "Live"}
            </div>

            {error ? (
              <div
                className="glass"
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 14,
                  border: "1px solid rgba(255,255,255,0.12)",
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: 6 }}>Error</div>
                <div style={{ fontSize: 13, opacity: 0.95, wordBreak: "break-word" }}>{error}</div>
              </div>
            ) : null}
          </div>
        </div>

        {/* TRACKLIST */}
        <div className="section">
          <div className="section-head">
            <h2>Tracks</h2>
            <span className="badge">{tracks.length} tracks</span>
          </div>

          <div className="row">
            {tracks.map((t) => (
              <TrackCard key={t.id} track={t} queue={tracks} />
            ))}
          </div>
        </div>

        {/* MORE BY ARTIST */}
        <div className="section">
          <div className="section-head">
            <h2>More by artist</h2>
            <span className="badge">{moreByArtist.length} tracks</span>
          </div>

          <div className="row">
            {moreByArtist.map((t) => (
              <TrackCard key={t.id} track={t} queue={moreByArtist} />
            ))}
          </div>
        </div>

        {/* Optional: show some related albums cards (if you want later) */}
        {/* We can add: "More albums by artist" using spotifyArtistAlbums */}
      </div>
    </div>
  );
}