import React from "react";
import { NavLink } from "react-router-dom";

export default function Navbar() {
  return (
    <>
      {/* SIDEBAR */}
      <aside className="sidebar glass">
        <div className="brand">IRIS😈</div>

        <NavLink className={({ isActive }) => `navitem ${isActive ? "active" : ""}`} to="/">
          Home
        </NavLink>
        <NavLink className={({ isActive }) => `navitem ${isActive ? "active" : ""}`} to="/search">
          Search
        </NavLink>
        <NavLink className={({ isActive }) => `navitem ${isActive ? "active" : ""}`} to="/library">
          Library
        </NavLink>

        <div className="recently">
          <div className="badge">Recently Played</div>
          <div className="recent-grid">
            <div className="recent-card">
              <div className="thumb" />
              <div className="meta" style={{ marginTop: 8 }}>Playlist A</div>
            </div>
            <div className="recent-card">
              <div className="thumb" />
              <div className="meta" style={{ marginTop: 8 }}>Playlist B</div>
            </div>
          </div>
        </div>
      </aside>

      {/* TOP BAR */}
      <div className="navbar glass">
        <span className="badge">Music only • No ads</span>

        <div className="searchbox">
          <input placeholder="Search songs, artists, albums..." />
        </div>

        <div className="userpill">≡</div>
      </div>
    </>
  );
}