import React, { useMemo, useState, useEffect } from "react";
import YouTube from "react-youtube";
import { usePlayer } from "../context/PlayerContext";
import { formatTime } from "../utils/formatTime";
import LyricsPanel from "./LyricsPanel";
import { addTrackToPlaylist, listPlaylists } from "../services/api";

export default function Player() {
  const {
    current,
    state,
    play,
    pause,
    seek,
    setVolume,
    next,
    prev,

    // youtube
    videoId,
    isLoadingVideo,
    playerError,
    registerYouTubePlayer,

    // ✅ new from PlayerContext
    isShuffle,
    repeatMode,
    toggleShuffle,
    cycleRepeat,
    handleEnd,
  } = usePlayer();

  const [lyricsOpen, setLyricsOpen] = useState(false);

  // ✅ playlist modal state
  const [plOpen, setPlOpen] = useState(false);
  const [pls, setPls] = useState([]);
  const [plErr, setPlErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    if (!plOpen) return;
    (async () => {
      try {
        setPlErr("");
        const data = await listPlaylists();
        setPls(Array.isArray(data) ? data : []);
      } catch (e) {
        setPlErr(e?.message || String(e));
        setPls([]);
      }
    })();
  }, [plOpen]);

  const coverStyle = useMemo(
    () => ({
      backgroundImage: current?.cover_url
        ? `url(${current.cover_url})`
        : current?.cover
        ? `url(${current.cover})`
        : undefined,
      backgroundSize: "cover",
      backgroundPosition: "center",
    }),
    [current]
  );

  const ytOpts = useMemo(
    () => ({
      height: "0",
      width: "0",
      playerVars: {
        autoplay: 1,
        controls: 0,
        rel: 0,
        modestbranding: 1,
      },
    }),
    []
  );

  const toggle = () => (state.playing ? pause() : play());

  if (!current) return null;

  async function onAddToPlaylist(playlistId) {
    try {
      setSaving(true);
      setSavedMsg("");
      setPlErr("");

      // ✅ normalize track fields to match backend schema
      const track = {
        id: current.id,
        title: current.title || current.name || "",
        artist:
          current.artist ||
          current.artists?.[0]?.name ||
          current.raw?.artists?.[0]?.name ||
          "",
        cover: current.cover || current.cover_url || null,
        preview: current.preview || current.preview_url || null,
      };

      await addTrackToPlaylist(playlistId, track);
      setSavedMsg("Added ✅");
      setTimeout(() => setSavedMsg(""), 1200);
      setPlOpen(false);
    } catch (e) {
      setPlErr(e?.message || String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {/* ✅ Hidden YouTube player (force remount when videoId changes) */}
      {videoId ? (
        <YouTube
          key={videoId}
          videoId={videoId}
          opts={ytOpts}
          onReady={(e) => {
            registerYouTubePlayer(e.target);
            try {
              e.target.seekTo(0, true);
              e.target.playVideo();
              e.target.setVolume(Math.round(state.volume * 100));
            } catch {}
          }}
          onStateChange={(e) => {
            // ended
            if (e?.data === 0) {
              // repeat one handled inside PlayerContext logic: for repeat one we just restart here
              if (repeatMode === "one") {
                try {
                  e.target.seekTo(0, true);
                  e.target.playVideo();
                } catch {}
                return;
              }
              handleEnd();
            }
          }}
        />
      ) : null}

      <div className="playerbar glass">
        <div className="player-left">
          <div className="cover-sm" style={coverStyle} />
          <div>
            <p className="player-title">{current.title}</p>
            <p className="player-artist">{current.artist}</p>

            {isLoadingVideo ? (
              <p className="meta" style={{ marginTop: 4, opacity: 0.8 }}>
                Searching YouTube...
              </p>
            ) : playerError ? (
              <p className="meta" style={{ marginTop: 4, color: "tomato" }}>
                {playerError}
              </p>
            ) : null}
          </div>
        </div>

        <div className="player-mid">
          <div className="controls">
            {/* ✅ Shuffle */}
            <button
              className={`ctrl ${isShuffle ? "active" : ""}`}
              onClick={toggleShuffle}
              title="Shuffle"
            >
              🔀
            </button>

            <button className="ctrl" onClick={prev} title="Previous">
              ⏮
            </button>

            <button className="ctrl primary" onClick={toggle} title="Play/Pause">
              {state.playing ? "⏸" : "▶"}
            </button>

            <button className="ctrl" onClick={next} title="Next">
              ⏭
            </button>

            {/* ✅ Repeat cycle */}
            <button
              className={`ctrl ${repeatMode !== "off" ? "active" : ""}`}
              onClick={cycleRepeat}
              title={`Repeat: ${repeatMode}`}
            >
              🔁
            </button>
          </div>

          <div className="seek">
            <span style={{ color: "var(--muted)", fontSize: 12 }}>
              {formatTime(state.currentTime)}
            </span>
            <input
              type="range"
              min="0"
              max={state.duration || 0}
              step="0.1"
              value={Math.min(state.currentTime, state.duration || 0)}
              onChange={(e) => seek(Number(e.target.value))}
              disabled={!videoId}
              title={!videoId ? "Waiting for YouTube..." : "Seek"}
            />
            <span style={{ color: "var(--muted)", fontSize: 12 }}>
              {formatTime(state.duration)}
            </span>
          </div>
        </div>

        <div className="player-right" style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {/* ✅ Add to playlist */}
          <button
            className="btn"
            onClick={() => setPlOpen(true)}
            title="Add to playlist"
            disabled={!current?.id}
          >
            ➕
          </button>

          <button className="btn" onClick={() => setLyricsOpen(true)}>
            Lyrics
          </button>

          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={state.volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            title="Volume"
            disabled={!videoId}
          />
        </div>
      </div>

      {/* ✅ Add-to-playlist modal */}
      {plOpen ? (
        <div
          onClick={() => setPlOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            className="glass"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(520px, 96vw)",
              padding: 16,
              borderRadius: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 18 }}>Add to playlist</div>
                <div style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>
                  Choose a playlist for: <b>{current?.title}</b>
                </div>
              </div>
              <button className="btn" onClick={() => setPlOpen(false)}>Close</button>
            </div>

            <div style={{ height: 10 }} />

            {plErr ? <div style={{ color: "tomato" }}>{plErr}</div> : null}
            {savedMsg ? <div style={{ color: "#7CFFB2" }}>{savedMsg}</div> : null}

            {pls.length === 0 ? (
              <p style={{ color: "var(--muted)" }}>
                No playlists found. Create one in Library first.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
                {pls.map((p) => (
                  <button
                    key={p.id}
                    className="btn"
                    disabled={saving}
                    onClick={() => onAddToPlaylist(p.id)}
                    style={{ textAlign: "left", padding: 12, borderRadius: 14 }}
                  >
                    <div style={{ fontWeight: 800 }}>{p.name}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12 }}>
                      Add current song here
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      <LyricsPanel open={lyricsOpen} onClose={() => setLyricsOpen(false)} />
    </>
  );
}