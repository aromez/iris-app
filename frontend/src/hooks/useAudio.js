import { useEffect, useRef, useState } from "react";

export default function useAudio() {
  const audioRef = useRef(new Audio());
  const [state, setState] = useState({
    playing: false,
    duration: 0,
    currentTime: 0,
    volume: 0.9
  });

  useEffect(() => {
    const a = audioRef.current;
    a.volume = state.volume;

    const onPlay = () => setState(s => ({ ...s, playing: true }));
    const onPause = () => setState(s => ({ ...s, playing: false }));
    const onTime = () => setState(s => ({ ...s, currentTime: a.currentTime }));
    const onMeta = () => setState(s => ({ ...s, duration: a.duration || 0 }));

    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("loadedmetadata", onMeta);

    return () => {
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("loadedmetadata", onMeta);
    };
  }, [state.volume]);

  const setSrc = (url) => {
    const a = audioRef.current;
    a.src = url;
    a.load();
  };

  const play = () => audioRef.current.play();
  const pause = () => audioRef.current.pause();
  const seek = (t) => { audioRef.current.currentTime = t; };
  const setVolume = (v) => {
    const val = Math.min(1, Math.max(0, v));
    audioRef.current.volume = val;
    setState(s => ({ ...s, volume: val }));
  };

  return { audioRef, state, setSrc, play, pause, seek, setVolume };
}