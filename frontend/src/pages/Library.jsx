import { useEffect, useState } from "react";
import { fetchTracks } from "../services/api";
import TrackCard from "../components/TrackCard";
import Navbar from "../components/Navbar";

const KEY = "mw_playlists_v1";

function loadPlaylists() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
  catch { return []; }
}
function savePlaylists(pl) {
  localStorage.setItem(KEY, JSON.stringify(pl));
}

export default function Library() {
  const [tracks, setTracks] = useState([]);
  const [playlists, setPlaylists] = useState(loadPlaylists());
  const [name, setName] = useState("");

  useEffect(() => { fetchTracks("").then(setTracks).catch(()=>setTracks([])); }, []);

  const create = () => {
    if (!name.trim()) return;
    const next = [...playlists, { id: crypto.randomUUID(), name: name.trim(), trackIds: [] }];
    setPlaylists(next);
    savePlaylists(next);
    setName("");
  };

  const addToFirst = (trackId) => {
    if (playlists.length === 0) return;
    const next = playlists.map((p, i) => i === 0 ? { ...p, trackIds: [...new Set([...p.trackIds, trackId])] } : p);
    setPlaylists(next);
    savePlaylists(next);
  };

  return (
    <div className="main">
      <Navbar />

      <div className="content">
        <div className="glass" style={{padding: 16}}>
          <div className="section-head">
            <h2>Your Library</h2>
            <span className="badge">Playlists (Local)</span>
          </div>

          <div style={{display:"flex", gap: 10}}>
            <input
              value={name}
              onChange={(e)=>setName(e.target.value)}
              placeholder="New playlist name"
              style={{
                flex:1, padding:"10px 12px", borderRadius: 14,
                border:"1px solid rgba(255,255,255,0.10)",
                background:"rgba(255,255,255,0.06)", color:"#fff"
              }}
            />
            <button className="btn" onClick={create}>Create</button>
          </div>

          <div style={{height: 12}} />

          {playlists.length === 0 ? (
            <p style={{color:"var(--muted)"}}>No playlists yet. Create one above.</p>
          ) : (
            <div style={{display:"flex", gap: 10, flexWrap:"wrap"}}>
              {playlists.map(p => (
                <div key={p.id} className="glass" style={{padding: 12, minWidth: 220}}>
                  <div style={{fontWeight: 800}}>{p.name}</div>
                  <div style={{color:"var(--muted)", fontSize: 13}}>{p.trackIds.length} songs</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="section">
          <div className="section-head">
            <h2>Add songs to first playlist (demo)</h2>
            <span className="badge">Tap a card to play • Button adds</span>
          </div>

          <div className="row">
            {tracks.slice(0, 12).map(t => (
              <div key={t.id} style={{position:"relative"}}>
                <TrackCard track={t} queue={tracks} />
                <button
                  className="btn"
                  style={{position:"absolute", top: 10, right: 10}}
                  onClick={(e)=>{ e.stopPropagation(); addToFirst(t.id); }}
                >
                  + Playlist
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}