// frontend/src/pages/Playlist.jsx
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getPlaylist } from "../services/api";
import { usePlayer } from "../context/PlayerContext";
import Navbar from "../components/Navbar";

export default function PlaylistPage() {
  const { id } = useParams();
  const { playAll, toggleShuffle, isShuffle, markPlaylistPlayed } = usePlayer();

  const [playlist, setPlaylist] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      try {
        setErr("");
        const data = await getPlaylist(id);
        setPlaylist(data.playlist);
        setTracks(data.tracks || []);
      } catch (e) {
        setErr(e?.message || String(e));
      }
    })();
  }, [id]);

  return (
    <div className="main">
      <Navbar />

      <div className="content">
        {err ? <div style={{ padding: 16, color: "tomato" }}>{err}</div> : null}

        {!playlist ? (
          <div style={{ padding: 16 }}>Loading…</div>
        ) : (
          <div className="glass" style={{ padding: 16 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 12,
              }}
            >
              <div>
                <h2 style={{ margin: 0 }}>{playlist.name}</h2>
                <div style={{ opacity: 0.7, marginTop: 6 }}>
                  {tracks.length} songs
                </div>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className="btn"
                  onClick={() => {
                    markPlaylistPlayed({ id: playlist.id, name: playlist.name });
                    playAll(tracks, 0);
                  }}
                  disabled={!tracks.length}
                >
                  Play All
                </button>

                <button
                  className="btn"
                  onClick={() => {
                    markPlaylistPlayed({ id: playlist.id, name: playlist.name });
                    if (!isShuffle) toggleShuffle();
                    playAll(tracks, 0);
                  }}
                  disabled={!tracks.length}
                >
                  Shuffle
                </button>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              {tracks.length === 0 ? (
                <p style={{ color: "var(--muted)" }}>
                  No songs yet. Use the Player ➕ to add songs.
                </p>
              ) : (
                tracks.map((t, idx) => (
                  <div
                    key={t.id}
                    onClick={() => {
                      markPlaylistPlayed({ id: playlist.id, name: playlist.name });
                      playAll(tracks, idx);
                    }}
                    style={{
                      display: "flex",
                      gap: 12,
                      padding: 10,
                      borderRadius: 12,
                      border: "1px solid rgba(255,255,255,0.10)",
                      marginBottom: 10,
                      cursor: "pointer",
                      alignItems: "center",
                      background: "rgba(255,255,255,0.04)",
                    }}
                  >
                    {t.cover ? (
                      <img
                        src={t.cover}
                        alt=""
                        width={48}
                        height={48}
                        style={{
                          borderRadius: 10,
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 10,
                          background: "rgba(255,255,255,0.06)",
                        }}
                      />
                    )}

                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700 }}>{t.title}</div>
                      <div style={{ opacity: 0.7, fontSize: 12 }}>
                        {t.artist}
                      </div>
                    </div>

                    <div style={{ opacity: 0.7 }}>▶</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}