import React, { useMemo, useState } from "react";
import YouTube from "react-youtube";
import { usePlayer } from "../context/PlayerContext";
import { formatTime } from "../utils/formatTime";
import LyricsPanel from "./LyricsPanel";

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
    videoId,
    isLoadingVideo,
    playerError,
    registerYouTubePlayer,
  } = usePlayer();

  const [lyricsOpen, setLyricsOpen] = useState(false);

  const coverStyle = useMemo(
    () => ({
      backgroundImage: current?.cover_url ? `url(${current.cover_url})` : undefined,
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

  return (
    <>
      {/* ✅ Hidden YouTube player (force remount when videoId changes) */}
      {videoId ? (
        <YouTube
          key={videoId} // ✅ muhimu: inafanya iframe ianze upya kila track
          videoId={videoId}
          opts={ytOpts}
          onReady={(e) => {
            registerYouTubePlayer(e.target);
            try {
              // ✅ hakikisha inaanza mwanzo
              e.target.seekTo(0, true);
              e.target.playVideo();
              e.target.setVolume(Math.round(state.volume * 100));
            } catch {}
          }}
          onStateChange={(e) => {
            // ended => next track
            if (e?.data === 0) next();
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
            <button className="ctrl" onClick={prev} title="Previous">⏮</button>
            <button className="ctrl primary" onClick={toggle} title="Play/Pause">
              {state.playing ? "⏸" : "▶"}
            </button>
            <button className="ctrl" onClick={next} title="Next">⏭</button>
          </div>

          <div className="seek">
            <span style={{ color: "var(--muted)", fontSize: 12 }}>{formatTime(state.currentTime)}</span>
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
            <span style={{ color: "var(--muted)", fontSize: 12 }}>{formatTime(state.duration)}</span>
          </div>
        </div>

        <div className="player-right">
          <button className="btn" onClick={() => setLyricsOpen(true)}>Lyrics</button>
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

      <LyricsPanel open={lyricsOpen} onClose={() => setLyricsOpen(false)} />
    </>
  );
}