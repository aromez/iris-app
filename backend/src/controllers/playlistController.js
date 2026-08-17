function mustDb(req) {
  const db = req.app.locals.db;
  if (!db) throw new Error("DB is not configured: app.locals.db is missing");
  return db;
}

export async function listPlaylists(req, res) {
  try {
    const db = mustDb(req);
    const playlists = await db.all(
      "SELECT id, name, created_at FROM playlists ORDER BY created_at DESC"
    );
    res.json(playlists);
  } catch (e) {
    console.error("LIST PLAYLISTS ERROR:", e);
    res.status(500).json({ error: "failed", message: e?.message || String(e) });
  }
}

export async function createPlaylist(req, res) {
  try {
    const db = mustDb(req);

    const name = String(req.body?.name || "").trim();
    if (!name) return res.status(400).json({ error: "name is required" });

    const result = await db.run("INSERT INTO playlists (name) VALUES (?)", [name]);
    const playlist = await db.get(
      "SELECT id, name, created_at FROM playlists WHERE id = ?",
      [result.lastID]
    );

    res.status(201).json(playlist);
  } catch (e) {
    console.error("CREATE PLAYLIST ERROR:", e);
    res.status(500).json({ error: "failed", message: e?.message || String(e) });
  }
}

export async function getPlaylist(req, res) {
  try {
    const db = mustDb(req);

    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: "invalid playlist id" });

    const playlist = await db.get(
      "SELECT id, name, created_at FROM playlists WHERE id = ?",
      [id]
    );
    if (!playlist) return res.status(404).json({ error: "playlist not found" });

    const tracks = await db.all(
      `SELECT track_id as id, title, artist, cover, preview, added_at
       FROM playlist_tracks
       WHERE playlist_id = ?
       ORDER BY added_at DESC`,
      [id]
    );

    res.json({ playlist, tracks });
  } catch (e) {
    console.error("GET PLAYLIST ERROR:", e);
    res.status(500).json({ error: "failed", message: e?.message || String(e) });
  }
}

export async function addTrackToPlaylist(req, res) {
  try {
    const db = mustDb(req);

    const playlistId = Number(req.params.id);
    if (!playlistId) return res.status(400).json({ error: "invalid playlist id" });

    const track = req.body?.track;
    if (!track) return res.status(400).json({ error: "track is required" });

    const trackId = String(track.id || "").trim();
    const title = String(track.title || "").trim();
    const artist = String(track.artist || "").trim();
    const cover = track.cover ? String(track.cover) : null;
    const preview = track.preview ? String(track.preview) : null;

    if (!trackId || !title || !artist) {
      return res.status(400).json({ error: "track must include id, title, artist" });
    }

    await db.run(
      `INSERT OR IGNORE INTO playlist_tracks
       (playlist_id, track_id, title, artist, cover, preview)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [playlistId, trackId, title, artist, cover, preview]
    );

    res.status(201).json({ ok: true });
  } catch (e) {
    console.error("ADD TRACK ERROR:", e);
    res.status(500).json({ error: "failed", message: e?.message || String(e) });
  }
}

export async function removeTrackFromPlaylist(req, res) {
  try {
    const db = mustDb(req);

    const playlistId = Number(req.params.id);
    const trackId = String(req.params.trackId || "").trim();
    if (!playlistId || !trackId) {
      return res.status(400).json({ error: "invalid playlist id or track id" });
    }

    await db.run(
      "DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?",
      [playlistId, trackId]
    );

    res.json({ ok: true });
  } catch (e) {
    console.error("REMOVE TRACK ERROR:", e);
    res.status(500).json({ error: "failed", message: e?.message || String(e) });
  }
}