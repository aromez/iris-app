import express from "express";
import axios from "axios";

const router = express.Router();

let cachedToken = null;
let tokenExpiresAt = 0;

async function getSpotifyToken() {
  if (accessToken && Date.now() < tokenExpiresAt - 10000) {
    return accessToken;
  }

  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!id || !secret) {
    throw new Error("Missing Spotify credentials in .env");
  }

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization:
        "Basic " + Buffer.from(id + ":" + secret).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  const data = await res.json();

  if (!res.ok) {
    console.error("Spotify token error:", data);
    throw new Error("Spotify token failed");
  }

  accessToken = data.access_token;
  tokenExpiresAt = Date.now() + data.expires_in * 1000;

  return accessToken;
}

// ✅ Top charts using official Top 50 Global playlist (can change later)
router.get("/top-playlist", async (req, res) => {
  try {
    const playlistId = req.query.id || "37i9dQZEVXbMDoHDwVN2tF"; // Top 50 Global
    const data = await spotifyGet(`https://api.spotify.com/v1/playlists/${playlistId}`, {
      market: "US",
    });
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: "top playlist failed" });
  }
});

// ✅ New releases
router.get("/new-releases", async (req, res) => {
  try {
    const country = req.query.country || "US";
    const limit = Number(req.query.limit || 12);
    const data = await spotifyGet("https://api.spotify.com/v1/browse/new-releases", {
      country,
      limit,
    });
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: "new releases failed" });
  }
});

// ✅ Artist details (for Trending Artists)
router.get("/artist/:id", async (req, res) => {
  try {
    const data = await spotifyGet(`https://api.spotify.com/v1/artists/${req.params.id}`);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: "artist failed" });
  }
});

export default router;