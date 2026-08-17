import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import { youtubeSearchTrack } from "../services/api";

const PlayerContext = createContext(null);

// ✅ Recent playlists storage
const RECENT_PL_KEY = "mw_recent_playlists_v1";
function loadRecentPlaylists() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_PL_KEY) || "[]");
  } catch {
    return [];
  }
}
function saveRecentPlaylists(items) {
  localStorage.setItem(RECENT_PL_KEY, JSON.stringify(items));
}

export function PlayerProvider({ children }) {
  const [queue, setQueue] = useState([]);
  const [current, setCurrent] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(-1);

  // ✅ shuffle + repeat
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState("off"); // off | one | all
  const [shuffleOrder, setShuffleOrder] = useState([]);

  // ✅ recent played playlists
  const [recentPlaylists, setRecentPlaylists] = useState(loadRecentPlaylists());

  const markPlaylistPlayed = useCallback((pl) => {
    if (!pl?.id || !pl?.name) return;
    setRecentPlaylists((prev) => {
      const cleaned = prev.filter((x) => String(x.id) !== String(pl.id));
      const next = [{ id: pl.id, name: pl.name }, ...cleaned].slice(0, 6);
      saveRecentPlaylists(next);
      return next;
    });
  }, []);

  // YouTube
  const [videoId, setVideoId] = useState(null);
  const [isLoadingVideo, setIsLoadingVideo] = useState(false);
  const [playerError, setPlayerError] = useState("");

  // Playback state (for UI controls)
  const [state, setState] = useState({
    playing: false,
    currentTime: 0,
    duration: 0,
    volume: 0.8,
  });

  const ytPlayerRef = useRef(null);
  const patchState = (patch) => setState((s) => ({ ...s, ...patch }));

  const registerYouTubePlayer = (player) => {
    ytPlayerRef.current = player;
    try {
      player.setVolume(Math.round(state.volume * 100));
    } catch {}
  };

  // Poll currentTime/duration when playing
  useEffect(() => {
    const player = ytPlayerRef.current;
    if (!player) return;

    let timer = null;
    if (state.playing) {
      timer = setInterval(async () => {
        try {
          const t = await player.getCurrentTime();
          const d = await player.getDuration();
          patchState({
            currentTime: Number.isFinite(t) ? t : 0,
            duration: Number.isFinite(d) ? d : 0,
          });
        } catch {}
      }, 500);
    }
    return () => timer && clearInterval(timer);
  }, [state.playing, videoId]);

  // ✅ helper: build a stable shuffle order
  const buildShuffleOrder = useCallback((n, startIdx = 0) => {
    const arr = Array.from({ length: n }, (_, i) => i);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    const pos = arr.indexOf(startIdx);
    if (pos > 0) {
      arr.splice(pos, 1);
      arr.unshift(startIdx);
    }
    return arr;
  }, []);

  const playTrack = async (track, q = []) => {
    const list = Array.isArray(q) ? q : [];
    const idx = list.findIndex((x) => String(x?.id) === String(track?.id));

    setQueue(list.length ? list : [track]);
    setCurrent(track);
    setCurrentIndex(idx >= 0 ? idx : 0);

    // update shuffle order if shuffle is ON
    if (isShuffle && list.length) {
      setShuffleOrder(buildShuffleOrder(list.length, idx >= 0 ? idx : 0));
    }

    patchState({ playing: true, currentTime: 0, duration: 0 });
    setPlayerError("");
    setVideoId(null);

    const title = track?.title || track?.name || "";
    const artist =
      track?.artist ||
      track?.artists?.[0]?.name ||
      track?.raw?.artists?.[0]?.name ||
      "";
    const query = `${artist} ${title}`.trim();

    if (!query) {
      setPlayerError("Missing track title/artist for YouTube search.");
      return;
    }

    try {
      setIsLoadingVideo(true);
      const yt = await youtubeSearchTrack(artist, `${title} official audio`);

      if (yt?.videoId) {
        setVideoId(yt.videoId);
      } else {
        setPlayerError("No YouTube result found.");
        patchState({ playing: false });
      }
    } catch (e) {
      setPlayerError(e?.message || String(e));
      patchState({ playing: false });
    } finally {
      setIsLoadingVideo(false);
    }
  };

  // ✅ Play All for playlist
  const playAll = async (tracks = [], startIndex = 0) => {
    const list = Array.isArray(tracks) ? tracks : [];
    const idx = Math.max(0, Math.min(startIndex, Math.max(0, list.length - 1)));
    if (!list.length) return;

    setQueue(list);
    setCurrentIndex(idx);
    setCurrent(list[idx]);

    if (isShuffle) {
      setShuffleOrder(buildShuffleOrder(list.length, idx));
    } else {
      setShuffleOrder([]);
    }

    await playTrack(list[idx], list);
  };

  const play = async () => {
    patchState({ playing: true });
    const player = ytPlayerRef.current;
    if (player) {
      try {
        player.playVideo();
      } catch {}
    }
  };

  const pause = async () => {
    patchState({ playing: false });
    const player = ytPlayerRef.current;
    if (player) {
      try {
        player.pauseVideo();
      } catch {}
    }
  };

  const stop = async () => {
    patchState({ playing: false, currentTime: 0 });
    const player = ytPlayerRef.current;
    if (player) {
      try {
        player.stopVideo();
      } catch {}
    }
  };

  const seek = async (seconds) => {
    const player = ytPlayerRef.current;
    if (player) {
      try {
        player.seekTo(Number(seconds) || 0, true);
        patchState({ currentTime: Number(seconds) || 0 });
      } catch {}
    }
  };

  const setVolume = async (v) => {
    const vol = Math.max(0, Math.min(1, Number(v)));
    patchState({ volume: vol });
    const player = ytPlayerRef.current;
    if (player) {
      try {
        player.setVolume(Math.round(vol * 100));
      } catch {}
    }
  };

  // ✅ shuffle toggle
  const toggleShuffle = () => {
    setIsShuffle((v) => {
      const nextVal = !v;
      if (nextVal && queue.length) {
        setShuffleOrder(buildShuffleOrder(queue.length, Math.max(currentIndex, 0)));
      } else {
        setShuffleOrder([]);
      }
      return nextVal;
    });
  };

  // ✅ repeat cycle
  const cycleRepeat = () => {
    setRepeatMode((m) => (m === "off" ? "one" : m === "one" ? "all" : "off"));
  };

  const next = async () => {
    if (!queue.length) return;

    // shuffle path
    if (isShuffle && shuffleOrder.length) {
      const pos = shuffleOrder.indexOf(currentIndex);
      const nextPos = pos + 1;

      if (nextPos < shuffleOrder.length) {
        const ni = shuffleOrder[nextPos];
        setCurrentIndex(ni);
        await playTrack(queue[ni], queue);
        return;
      }

      // reached end
      if (repeatMode === "all") {
        const newOrder = buildShuffleOrder(queue.length, shuffleOrder[0] ?? 0);
        setShuffleOrder(newOrder);
        const ni = newOrder[0] ?? 0;
        setCurrentIndex(ni);
        await playTrack(queue[ni], queue);
      }
      return;
    }

    // normal order
    if (currentIndex < queue.length - 1) {
      const ni = currentIndex + 1;
      setCurrentIndex(ni);
      await playTrack(queue[ni], queue);
      return;
    }

    // end reached
    if (repeatMode === "all") {
      setCurrentIndex(0);
      await playTrack(queue[0], queue);
    }
  };

  const prev = async () => {
    if (!queue.length) return;

    if (isShuffle && shuffleOrder.length) {
      const pos = shuffleOrder.indexOf(currentIndex);
      const prevPos = pos - 1;
      if (prevPos >= 0) {
        const pi = shuffleOrder[prevPos];
        setCurrentIndex(pi);
        await playTrack(queue[pi], queue);
      }
      return;
    }

    if (currentIndex > 0) {
      const pi = currentIndex - 1;
      setCurrentIndex(pi);
      await playTrack(queue[pi], queue);
      return;
    }

    if (repeatMode === "all" && queue.length) {
      const pi = queue.length - 1;
      setCurrentIndex(pi);
      await playTrack(queue[pi], queue);
    }
  };

  // ✅ called when video ends
  const handleEnd = async () => {
    if (repeatMode === "one") return; // Player.jsx restarts same song
    await next();
  };

  const value = useMemo(
    () => ({
      queue,
      current,
      currentIndex,
      state,

      // player controls
      play,
      pause,
      stop,
      seek,
      setVolume,

      // navigation
      next,
      prev,

      // track/queue API
      playTrack,
      playAll,

      // shuffle/repeat API
      isShuffle,
      repeatMode,
      toggleShuffle,
      cycleRepeat,
      handleEnd,

      // recent playlists
      recentPlaylists,
      markPlaylistPlayed,

      // youtube state
      videoId,
      isLoadingVideo,
      playerError,
      registerYouTubePlayer,
    }),
    [
      queue,
      current,
      currentIndex,
      state,
      videoId,
      isLoadingVideo,
      playerError,
      isShuffle,
      repeatMode,
      recentPlaylists,
      markPlaylistPlayed,
    ]
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}