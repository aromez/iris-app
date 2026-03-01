import { useEffect, useState } from "react";
import { usePlayer } from "../context/PlayerContext";
import { fetchLyrics } from "../services/api";

export default function LyricsPanel({ open, onClose }) {
  const { current } = usePlayer();
  const [lyrics, setLyrics] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !current) return;

    let alive = true;

    async function load() {
      setLoading(true);
      try {
        const data = await fetchLyrics(current.artist, current.title);
        if (!alive) return;
        setLyrics(data?.lyrics || "No lyrics found.");
      } catch {
        if (!alive) return;
        setLyrics("Lyrics not available.");
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [open, current]);

  if (!open) return null;

  return (
    <div className="lyrics-overlay">
      <div className="lyrics-box glass">
        <div className="lyrics-header">
          <h3>{current?.title}</h3>
          <button onClick={onClose}>Close</button>
        </div>

        {loading ? (
          <p>Loading lyrics...</p>
        ) : (
          <pre className="lyrics-text">{lyrics}</pre>
        )}
      </div>
    </div>
  );
}