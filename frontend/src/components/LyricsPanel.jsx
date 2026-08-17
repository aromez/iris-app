import { useEffect, useMemo, useRef, useState } from "react";
import { usePlayer } from "../context/PlayerContext";
import { fetchSyncedLyrics } from "../services/api";
import { parseLRC, getActiveLineIndex } from "../utils/parseLRC";

export default function LyricsPanel({ open, onClose }) {
  const { current, state, seek } = usePlayer();

  const [lrcText, setLrcText] = useState("");
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);

  const syncedLines = useMemo(() => parseLRC(lrcText), [lrcText]);
  const hasSynced = syncedLines.length > 0;

  const activeIdx = useMemo(() => {
    if (!hasSynced) return -1;
    return getActiveLineIndex(syncedLines, state?.currentTime || 0, offset);
  }, [hasSynced, syncedLines, state?.currentTime, offset]);

  const scrollerRef = useRef(null);
  const lineRefs = useRef({});

  // ✅ auto-fetch synced lyrics from backend
  useEffect(() => {
    if (!open || !current?.artist || !current?.title) return;

    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setOffset(0);
        setLrcText("");

        const durationMs = state?.duration ? Math.floor(state.duration * 1000) : undefined;
        const r = await fetchSyncedLyrics(current.artist, current.title, durationMs);

        if (!alive) return;
        setLrcText(r?.lrc || "");
      } catch {
        if (!alive) return;
        setLrcText("");
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [open, current?.artist, current?.title]); // (tunaacha duration isisababishwe refetch sana)

  // auto-scroll active line
  useEffect(() => {
    if (!open) return;
    if (activeIdx < 0) return;

    const box = scrollerRef.current;
    const el = lineRefs.current[activeIdx];
    if (!box || !el) return;

    const top = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2;
    box.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, [open, activeIdx]);

  if (!open) return null;

  return (
    <div className="lyrics-overlay" onClick={onClose}>
      <div className="lyrics-box glass" onClick={(e) => e.stopPropagation()}>
        <div className="lyrics-header">
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <h3 style={{ margin: 0 }}>{current?.title}</h3>
            <div style={{ opacity: 0.75, fontSize: 12 }}>{current?.artist}</div>
          </div>
          <button onClick={onClose}>Close</button>
        </div>

        {/* Offset only */}
        <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 10, flexWrap: "wrap" }}>
          <div style={{ opacity: 0.75, fontSize: 12 }}>
            {loading ? "Fetching synced lyrics…" : `Synced lines: ${hasSynced ? syncedLines.length : 0}`}
          </div>

          <div style={{ flex: 1 }} />

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <div style={{ opacity: 0.75, fontSize: 12 }}>Offset</div>
            <input
              type="range"
              min={-5}
              max={5}
              step={0.1}
              value={offset}
              onChange={(e) => setOffset(Number(e.target.value))}
              disabled={!hasSynced}
              style={{ width: 180 }}
              title="Fix timing mismatch"
            />
            <div style={{ opacity: 0.75, fontSize: 12, width: 52, textAlign: "right" }}>
              {offset.toFixed(1)}s
            </div>
          </div>
        </div>

        {/* Synced viewer */}
        <div
          ref={scrollerRef}
          style={{
            marginTop: 12,
            border: "1px solid rgba(255,255,255,0.10)",
            borderRadius: 12,
            background: "rgba(255,255,255,0.04)",
            padding: 12,
            overflow: "auto",
            maxHeight: 460,
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)",
            maskImage:
              "linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)",
          }}
        >
          {loading ? (
            <div style={{ opacity: 0.8, fontSize: 13 }}>Loading…</div>
          ) : !hasSynced ? (
            <div style={{ opacity: 0.8, fontSize: 13 }}>
              No synced lyrics found from public sources.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {syncedLines.map((ln, idx) => {
                const dist = activeIdx < 0 ? 999 : Math.abs(idx - activeIdx);

                let opacity = 1;
                if (dist >= 8) opacity = 0.18;
                else if (dist >= 5) opacity = 0.3;
                else if (dist >= 3) opacity = 0.45;
                else if (dist >= 1) opacity = 0.7;

                const isActive = idx === activeIdx;

                return (
                  <div
                    key={`${ln.t}-${idx}`}
                    ref={(el) => { if (el) lineRefs.current[idx] = el; }}
                    onClick={() => typeof seek === "function" && seek(Math.max(0, ln.t - (offset || 0)))}
                    style={{
                      cursor: "pointer",
                      padding: "8px 10px",
                      borderRadius: 12,
                      opacity,
                      transition: "opacity 180ms ease, transform 180ms ease",
                      transform: isActive ? "scale(1.02)" : "scale(1)",
                      background: isActive ? "rgba(255,255,255,0.10)" : "transparent",
                      border: isActive ? "1px solid rgba(255,255,255,0.18)" : "1px solid transparent",
                      fontWeight: isActive ? 900 : 600,
                      lineHeight: 1.55,
                    }}
                  >
                    {ln.text}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}