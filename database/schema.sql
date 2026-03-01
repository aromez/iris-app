-- Optional schema if you later move from demo array to real DB

CREATE TABLE artists (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE tracks (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  artist_id INT REFERENCES artists(id),
  genre TEXT,
  duration_sec INT,
  cover_url TEXT,
  audio_url TEXT NOT NULL
);

CREATE TABLE playlists (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE playlist_tracks (
  playlist_id INT REFERENCES playlists(id),
  track_id INT REFERENCES tracks(id),
  position INT,
  PRIMARY KEY (playlist_id, track_id)
);