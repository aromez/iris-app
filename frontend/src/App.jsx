import React, { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { PlayerProvider } from "./context/PlayerContext";

import Home from "./pages/Home";
import Search from "./pages/Search";
import Library from "./pages/Library";
import Playlist from "./pages/Playlist";
import Artist from "./pages/Artist";
import Album from "./pages/Album";
import Genre from "./pages/Genre"; // ✅ ADD

import Player from "./components/Player";

// ✅ helper: scroll to top on route change
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <PlayerProvider>
      <div className="app-shell">
        <ScrollToTop />

        <Routes>
          <Route path="/" element={<Home />} />

          {/* unaweza kuacha /search route, lakini ukiondoa search bar juu bado route inaweza kubaki */}
          <Route path="/search" element={<Search />} />

          <Route path="/library" element={<Library />} />
          <Route path="/playlist/:id" element={<Playlist />} />
          <Route path="/artist/:id" element={<Artist />} />
          <Route path="/album/:id" element={<Album />} />

          {/* ✅ NEW: genre pages */}
          <Route path="/genre/:name" element={<Genre />} />

          {/* ✅ catch-all: redirect to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        {/* Bottom player */}
        <Player />
      </div>
    </PlayerProvider>
  );
}