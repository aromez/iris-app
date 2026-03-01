import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import TrackCard from "../components/TrackCard";
import PlaylistCard from "../components/PlaylistCard";
import {
  spotifyArtist,
  spotifyArtistTopTracks,
  spotifyArtistAlbums,
} from "../services/api";

const FALLBACK_ARTIST = "/images/artist-1.jpg";
const FALLBACK_COVER = "/images/cover-1.jpg";

export default function Artist() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [artist, setArtist] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [albums, setAlbums] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;

    async function loadArtist() {
      setLoading(true);
      setError("");

      try {
        // 1) Artist details
        const a = await spotifyArtist(id);

        // 2) Top tracks
        const top = await spotifyArtistTopTracks(id, 10);

        // normalize tracks -> TrackCard + PlayerContext
        const normalizedTracks = (top?.tracks || [])
          .filter(Boolean)
          .map((t) => ({
            id: t.id,
            title: t.name,
            artist: t.artists?.[0]?.name || a?.name || "Unknown",
            artistId: t.artists?.[0]?.id || a?.id,
            cover_url: t.album?.images?.[0]?.url || "",
            albumId: t.album?.id,
            preview_url: t.preview_url,
            raw: t,
          }));

        // 3) Albums
        const al = await spotifyArtistAlbums(id, 12);
        const artistAlbums = al?.albums || [];

        if (!alive) return;
        setArtist(a);
        setTracks(normalizedTracks);
        setAlbums(artistAlbums);
        setLoading(false);
      } catch (e) {
        console.error("ARTIST PAGE ERROR:", e);
        const msg = e?.message || String(e);

        if (!alive) return;
        setError(msg);
        setArtist(null);
        setTracks([]);
        setAlbums([]);
        setLoading(false);
      }
    }

    if (id) loadArtist();

    return () => {
      alive = false;
    };
  }, [id]);

  const heroImage =
    artist?.images?.[0]?.url ||
    artist?.raw?.picture_xl ||
    artist?.raw?.picture_big ||
    FALLBACK_ARTIST;

  const popularity =
    artist?.popularity ?? artist?.raw?.nb_fan ?? "-";

  const openAlbum = (albumId) => navigate(`/album/${albumId}`);

  // split albums into grid rows (optional)
  const albumGrid = useMemo(() => albums.slice(0, 12), [albums]);

  return (
    <div className="main">
      <Navbar />

      <div className="content">
        {/* HERO */}
        <div className="hero glass" style={{ alignItems: "center" }}>
          <div
            className="hero-img"
            style={{
              backgroundImage: `url(${heroImage})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              borderRadius: 16,
            }}
          />

          <div style={{ position: "relative", flex: 1 }}>
            <h1 style={{ marginBottom: 6 }}>
              {artist?.name || "Artist"}
            </h1>

            <div className="sub" style={{ marginBottom: 10 }}>
              {loading
                ? "Loading artist..."
                : error
                ? "Failed to load artist."
                : "Live artist details"}
            </div>

            {/* short details */}
            <div
              className="glass"
              style={{
                padding: 12,
                borderRadius: 14,
                border: "1px solid rgba(255,255,255,0.12)",
                display: "flex",
                gap: 16,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <div style={{ fontSize: 13, opacity: 0.9 }}>
                <strong>Popularity:</strong> {popularity}
              </div>

              <div style={{ fontSize: 13, opacity: 0.9 }}>
                <strong>Top Tracks:</strong> {tracks.length}
              </div>

              <div style={{ fontSize: 13, opacity: 0.9 }}>
                <strong>Albums:</strong> {albums.length}
              </div>

              {/* genres (if available) */}
              <div style={{ fontSize: 13, opacity: 0.9 }}>
                <strong>Genre:</strong>{" "}
                {artist?.genres?.[0] || "—"}
              </div>
            </div>

            {/* error banner */}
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
                <div style={{ fontSize: 13, opacity: 0.95, wordBreak: "break-word" }}>
                  {error}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* TOP TRACKS */}
        <div className="section">
          <div className="section-head">
            <h2>Top Tracks</h2>
            <span className="badge">{tracks.length} tracks</span>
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
            <span className="badge">{albums.length} albums</span>
          </div>

          <div className="grid">
            {albumGrid.map((al) => (
              <div
                key={al.id}
                onClick={() => openAlbum(al.id)}
                style={{ cursor: "pointer" }}
              >
                <PlaylistCard
                  id={al.id}
                  title={al.name}
                  subtitle={al.artists?.[0]?.name || artist?.name || "Album"}
                  cover={al.images?.[0]?.url || FALLBACK_COVER}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}