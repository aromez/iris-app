import React from "react";
import { NavLink } from "react-router-dom";

const TABS = [
  { label: "Trending", slug: "trending" },
  { label: "Bongo Flava", slug: "bongo" },
  { label: "Hip-Hop", slug: "hiphop" },
  { label: "R&B", slug: "rnb" },
  { label: "Afrobeats", slug: "afrobeats" },
  { label: "Amapiano", slug: "amapiano" },
  { label: "Gospel", slug: "gospel" },
  { label: "EDM / Dance", slug: "edm" },
];

export default function GenreTabs() {
  return (
    <div
      className="glass"
      style={{
        padding: 10,
        borderRadius: 16,
        display: "flex",
        gap: 8,
        flexWrap: "wrap",
        alignItems: "center",
      }}
    >
      {TABS.map((t) => (
        <NavLink
          key={t.slug}
          to={`/genre/${t.slug}`}
          className={({ isActive }) => (isActive ? "btn" : "btn")}
          style={({ isActive }) => ({
            textDecoration: "none",
            padding: "8px 12px",
            borderRadius: 999,
            fontWeight: 800,
            fontSize: 13,
            background: isActive ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.10)",
            color: "#fff",
          })}
        >
          {t.label}
        </NavLink>
      ))}
    </div>
  );
}