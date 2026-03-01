import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { youtubeSearchTrack } from "../services/api";

const PlayerContext = createContext(null);

export function PlayerProvider({ children }) {
  const [queue, setQueue] = useState([]);
  const [current, setCurrent] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(-1);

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
    // set initial volume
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

  const playTrack = async (track, q = []) => {
    const list = Array.isArray(q) ? q : [];
    const idx = list.findIndex((x) => String(x?.id) === String(track?.id));

    setQueue(list.length ? list : [track]);
    setCurrent(track);
    setCurrentIndex(idx >= 0 ? idx : 0);

    patchState({ playing: true, currentTime: 0, duration: 0 });
    setPlayerError("");
    setVideoId(null);

    const title = track?.title || track?.name || "";
    const artist = track?.artist || track?.artists?.[0]?.name || track?.raw?.artists?.[0]?.name || "";
    const query = `${artist} ${title}`.trim();

    if (!query) {
      setPlayerError("Missing track title/artist for YouTube search.");
      return;
    }

    try {
      setIsLoadingVideo(true);

      // Improve matching (optional but helps)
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

  const next = async () => {
    if (!queue.length) return;
    const ni = (currentIndex + 1) % queue.length;
    setCurrentIndex(ni);
    await playTrack(queue[ni], queue);
  };

  const prev = async () => {
    if (!queue.length) return;
    const pi = (currentIndex - 1 + queue.length) % queue.length;
    setCurrentIndex(pi);
    await playTrack(queue[pi], queue);
  };

  const value = useMemo(
    () => ({
      queue,
      current,
      currentIndex,
      state,
      play,
      pause,
      stop,
      seek,
      setVolume,
      next,
      prev,
      playTrack,
      videoId,
      isLoadingVideo,
      playerError,
      registerYouTubePlayer,
    }),
    [queue, current, currentIndex, state, videoId, isLoadingVideo, playerError]
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}