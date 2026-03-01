import React from "react";
import { usePlayer } from "../context/PlayerContext";

const FALLBACK = "/images/cover-1.jpg";

export default function TrackCard({ track, queue }) {
  const { playTrack } = usePlayer();

  if (!track) return null;

  const cover = track.cover_url || FALLBACK;

  const handlePlay = () => {
    if (!track) return;

    // kuhakikisha queue ni array
    const safeQueue = Array.isArray(queue) ? queue : [track];

    playTrack(track, safeQueue);
  };

  return (
    <div
      className="card glass"
      role="button"
      tabIndex={0}
      onClick={handlePlay}
      onKeyDown={(e) => e.key === "Enter" && handlePlay()}
      style={{ cursor: "pointer" }}
    >
      <div
        className="thumb square"
        style={{
          backgroundImage: `url(${cover})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      <div className="title">{track.title || "Unknown title"}</div>

      <p className="meta">
        {track.artist || "Unknown artist"}
      </p>
    </div>
  );
}