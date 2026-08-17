import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext";

export default function Navbar() {
  const { recentPlaylists } = usePlayer();
  const navigate = useNavigate();

  return (
    <>
      {/* SIDEBAR */}
      <aside className="sidebar glass">
        <div className="brand">IRIS😈</div>

        <NavLink className={({ isActive }) => `navitem ${isActive ? "active" : ""}`} to="/">
          Home
        </NavLink>

        {/* NOTE: search link unaweza kuacha au kuondoa. Hii sio ile top search bar. */}
        <NavLink className={({ isActive }) => `navitem ${isActive ? "active" : ""}`} to="/search">
          Search
        </NavLink>

        <NavLink className={({ isActive }) => `navitem ${isActive ? "active" : ""}`} to="/library">
          Library
        </NavLink>

        <div className="recently">
          <div className="badge">Recently Played</div>

          {recentPlaylists && recentPlaylists.length ? (
            <div className="recent-grid">
              {recentPlaylists.map((p) => (
                <div
                  key={p.id}
                  className="recent-card"
                  style={{ cursor: "pointer" }}
                  title="Open playlist"
                  onClick={() => navigate(`/playlist/${p.id}`)}
                >
                  <div className="thumb" />
                  <div className="meta" style={{ marginTop: 8 }}>
                    {p.name}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 10 }}>
              No recent playlists yet.
            </div>
          )}
        </div>
      </aside>
    </>
  );
}