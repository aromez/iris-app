import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import TrackCard from "../components/TrackCard";
import PlaylistCard from "../components/PlaylistCard";
import GenreTabs from "../components/GenreTabs";
import {
  spotifyTopPlaylist,
  spotifyNewReleases,
  spotifyArtist,
  spotifyRandomWorld,
} from "../services/api";

const HERO_FALLBACKS = [
  "/images/cover-1.jpg",
  "/images/cover-2.jpg",
  "/images/cover-3.jpg",
  "/images/cover-4.jpg",
];

export default function Home() {
  const [worldTracks, setWorldTracks] = useState([]);
  const navigate = useNavigate();

  const [topTracks, setTopTracks] = useState([]); // array ya normalized tracks
  const [trendingArtists, setTrendingArtists] = useState([]); // array ya artist objects
  const [albums, setAlbums] = useState([]); // array ya albums

  // ✅ HERO slideshow state
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    let alive = true;

    async function loadHome() {
      try {
        // ✅ 0) Random worldwide mix
        const world = await spotifyRandomWorld(5, 8);
        if (!alive) return;
        setWorldTracks(world?.tracks || []);

        // 1) Top playlist tracks
        const pl = await spotifyTopPlaylist();

        // backend yako kwa sasa inarudisha tracks kama array ya objects
        // Home yako ya zamani ilitegemea pl.tracks.items - sasa tunasupport zote mbili.
        const rawTracks =
          Array.isArray(pl?.tracks)
            ? pl.tracks
            : pl?.tracks?.items?.map((x) => x?.track).filter(Boolean) || [];

        const tracks = rawTracks
          .filter(Boolean)
          .slice(0, 12)
          .map((t) => ({
            id: String(t.id),
            title: t.title || t.name,
            artist: t.artist || t.artists?.[0]?.name || "Unknown",
            artistId: t.artistId || t.artists?.[0]?.id || t.raw?.artist?.id,
            cover_url: t.cover_url || t.album?.images?.[0]?.url || t.album?.cover || "",
            albumId: t.albumId || t.album?.id,
            preview_url: t.preview_url || t.preview || null,
            raw: t.raw || t,
          }));

        if (!alive) return;
        setTopTracks(tracks);

        // 2) Trending artists (unique kutoka tracks)
        const artistIds = Array.from(
          new Set(tracks.map((t) => t.artistId).filter(Boolean))
        ).slice(0, 7);

        const artistDetails = await Promise.all(artistIds.map((id) => spotifyArtist(id)));
        if (!alive) return;
        setTrendingArtists(artistDetails.filter(Boolean));

        // 3) New releases albums
        const nr = await spotifyNewReleases();
        const alb = nr?.albums?.items || nr?.albums || [];
        if (!alive) return;
        setAlbums(alb);
      } catch (e) {
        console.error("HOME LOAD ERROR:", e);
        if (!alive) return;
        setWorldTracks([]);
        setTopTracks([]);
        setTrendingArtists([]);
        setAlbums([]);
      }
    }

    loadHome();
    return () => {
      alive = false;
    };
  }, []);

  // ✅ slides data: topTracks => hero slides
  const heroSlides = useMemo(() => {
    const fromTracks = topTracks
      .filter((t) => t?.cover_url)
      .slice(0, 6)
      .map((t) => ({
        key: `track-${t.id}`,
        image: t.cover_url,
        title: t.title,
        subtitle: t.artist,
        cta: "Play",
        onClick: () => {
          // optional: play track when clicking hero
          // (tunaachia user awashe kwa TrackCard, ila unaweza kuongeza play hapa later)
          navigate(`/search`);
        },
      }));

    if (fromTracks.length >= 2) return fromTracks;

    // fallback slides
    return HERO_FALLBACKS.map((img, idx) => ({
      key: `fallback-${idx}`,
      image: img,
      title: "Featured Music",
      subtitle: "Trending songs, artists & albums",
      cta: "Explore",
      onClick: () => navigate("/search"),
    }));
  }, [topTracks, navigate]);

  // ✅ auto-rotate
  useEffect(() => {
    if (!heroSlides.length) return;

    const t = setInterval(() => {
      setHeroIndex((i) => (i + 1) % heroSlides.length);
    }, 4000);

    return () => clearInterval(t);
  }, [heroSlides.length]);

  // ✅ keep heroIndex valid when slides change
  useEffect(() => {
    if (heroIndex >= heroSlides.length) setHeroIndex(0);
  }, [heroSlides.length, heroIndex]);

  const openArtist = (id) => navigate(`/artist/${id}`);
  const openAlbum = (id) => navigate(`/album/${id}`);

  // split albums into two rows
  const trendingAlbums = useMemo(() => albums.slice(0, 4), [albums]);
  const newReleases = useMemo(() => albums.slice(4, 8), [albums]);

  const active = heroSlides[heroIndex];

  return (
    <div className="main">
      <Navbar />

      <div className="content">
        <GenreTabs />
  <div style={{ height: 12 }} />

        {/* ✅ HERO SLIDESHOW */}
        <div
          className="hero glass"
          style={{
            position: "relative",
            overflow: "hidden",
            padding: 0,
            minHeight: 170,
          }}
        >
          {/* Background image */}
          <div
            className="hero-img"
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: `url(${active?.image})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              filter: "blur(8px)",
              transform: "scale(1.1)",
              opacity: 0.55,
            }}
          />

          {/* Foreground */}
          <div
            style={{
              position: "relative",
              display: "flex",
              gap: 18,
              padding: 18,
              alignItems: "center",
            }}
          >
            {/* Cover card */}
            <div
              style={{
                width: 110,
                height: 110,
                borderRadius: 18,
                backgroundImage: `url(${active?.image})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
                flex: "0 0 auto",
              }}
            />

            {/* Text */}
            <div style={{ flex: 1 }}>
              <h1 style={{ margin: 0 }}>{active?.title || "Featured Music"}</h1>
              <div className="sub" style={{ marginTop: 6 }}>
                {active?.subtitle || "Live data (artists, albums, charts)"}
              </div>

              <div style={{ marginTop: 12, display: "flex", gap: 10, alignItems: "center" }}>
                <button className="btn" onClick={active?.onClick}>
                  {active?.cta || "Explore"}
                </button>

                <div style={{ display: "flex", gap: 7, alignItems: "center" }}>
                  {heroSlides.map((_, i) => (
                    <button
                      key={heroSlides[i].key}
                      onClick={() => setHeroIndex(i)}
                      title={`Slide ${i + 1}`}
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: 99,
                        border: "none",
                        cursor: "pointer",
                        background: i === heroIndex ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.35)",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Next/Prev */}
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="btn"
                onClick={() =>
                  setHeroIndex((i) => (i - 1 + heroSlides.length) % heroSlides.length)
                }
                title="Previous"
              >
                ◀
              </button>
              <button
                className="btn"
                onClick={() => setHeroIndex((i) => (i + 1) % heroSlides.length)}
                title="Next"
              >
                ▶
              </button>
            </div>
          </div>
        </div>

        {/* ✅ DISCOVER WORLDWIDE */}
        <div className="section">
          <div className="section-head">
            <h2>Discover Worldwide</h2>
            <span className="badge">{worldTracks.length} tracks</span>
          </div>

          <div className="row">
            {worldTracks.slice(0, 10).map((t) => (
              <TrackCard key={`${t.id}-${t.countryCode || "W"}`} track={t} queue={worldTracks} />
            ))}
          </div>
        </div>

        {/* TOP CHARTS */}
        <div className="section">
          <div className="section-head">
            <h2>Top Charts</h2>
            <span className="badge">{topTracks.length} tracks</span>
          </div>

          <div className="row">
            {topTracks.slice(0, 7).map((t) => (
              <TrackCard key={t.id} track={t} queue={topTracks} />
            ))}
          </div>
        </div>

        {/* TRENDING ARTISTS */}
        <div className="section">
          <div className="section-head">
            <h2>Trending Artists</h2>
            <span className="badge">{trendingArtists.length} Artists</span>
          </div>

          <div className="row">
            {trendingArtists.slice(0, 7).map((a) => (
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
                    backgroundImage: `url(${a.images?.[0]?.url || a.picture?.xl || "/images/artist-1.jpg"})`,
                  }}
                />
                <div className="title">{a.name}</div>
                <div className="meta">Artist • Popularity {a.popularity ?? "-"}</div>
              </div>
            ))}
          </div>
        </div>

        {/* TRENDING ALBUMS */}
        <div className="section">
          <div className="section-head">
            <h2>Trending Albums</h2>
            <span className="badge">Live</span>
          </div>

          <div className="grid">
            {trendingAlbums.map((al) => (
              <div key={al.id} onClick={() => openAlbum(al.id)} style={{ cursor: "pointer" }}>
                <PlaylistCard
                  id={al.id}
                  title={al.name || al.title}
                  subtitle={al.artists?.[0]?.name || al.artist?.name || "Album"}
                  cover={al.images?.[0]?.url || al.cover || "/images/cover-1.jpg"}
                />
              </div>
            ))}
          </div>
        </div>

        {/* NEW RELEASES */}
        <div className="section">
          <div className="section-head">
            <h2>New Releases</h2>
            <span className="badge">Live</span>
          </div>

          <div className="grid">
            {newReleases.map((al) => (
              <div key={al.id} onClick={() => openAlbum(al.id)} style={{ cursor: "pointer" }}>
                <PlaylistCard
                  id={al.id}
                  title={al.name || al.title}
                  subtitle={al.artists?.[0]?.name || al.artist?.name || "Album"}
                  cover={al.images?.[0]?.url || al.cover || "/images/cover-1.jpg"}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}