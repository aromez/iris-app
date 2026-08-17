import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { createPlaylist, listPlaylists } from "../services/api";
import { useNavigate } from "react-router-dom";

export default function Library() {
  const [playlists, setPlaylists] = useState([]);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const navigate = useNavigate();

  const load = async () => {
    try {
      setErr("");
      const data = await listPlaylists();
      setPlaylists(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr(e?.message || String(e));
      setPlaylists([]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async () => {
    const n = name.trim();
    if (!n) return;

    try {
      setErr("");
      const created = await createPlaylist(n);
      setName("");
      // show new playlist at top
      setPlaylists((p) => [created, ...p]);
    } catch (e) {
      setErr(e?.message || String(e));
    }
  };

  return (
    <div className="main">
      <Navbar />

      <div className="content">
        <div className="glass" style={{ padding: 16 }}>
          <div className="section-head">
            <h2>Your Library</h2>
            <span className="badge">Playlists</span>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="New playlist name"
              style={{
                flex: 1,
                padding: "10px 12px",
                borderRadius: 14,
                border: "1px solid rgba(255,255,255,0.10)",
                background: "rgba(255,255,255,0.06)",
                color: "#fff",
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") create();
              }}
            />
            <button className="btn" onClick={create}>
              Create
            </button>
          </div>

          <div style={{ height: 12 }} />

          {err ? <p style={{ color: "tomato" }}>{err}</p> : null}

          {playlists.length === 0 ? (
            <p style={{ color: "var(--muted)" }}>
              No playlists yet. Create one above.
            </p>
          ) : (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {playlists.map((p) => (
                <div
                  key={p.id}
                  className="glass"
                  style={{ padding: 12, minWidth: 220, cursor: "pointer" }}
                  onClick={() => navigate(`/playlist/${p.id}`)}
                  title="Open playlist"
                >
                  <div style={{ fontWeight: 800 }}>{p.name}</div>
                  <div style={{ color: "var(--muted)", fontSize: 13 }}>
                    Open
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* NOTE:
           Hapa hatuongezi “add songs” section tena,
           kwa sababu song adding itafanyika kupitia Player “Add to playlist” icon
           kama ulivyoomba.
        */}
      </div>
    </div>
  );
}