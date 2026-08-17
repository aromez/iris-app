// frontend/src/utils/parseLRC.js
// Parses LRC: [mm:ss.xx] line
export function parseLRC(text = "") {
  const lines = String(text || "").split(/\r?\n/);
  const out = [];

  const timeRe = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const times = [];
    let m;
    while ((m = timeRe.exec(line)) !== null) {
      const mm = Number(m[1]);
      const ss = Number(m[2]);
      const frac = m[3] ? Number(m[3].padEnd(3, "0")) : 0; // ms
      const t = mm * 60 + ss + frac / 1000;
      if (Number.isFinite(t)) times.push(t);
    }

    const textOnly = line.replace(timeRe, "").trim();
    if (!times.length) continue;

    for (const t of times) out.push({ t, text: textOnly });
  }

  out.sort((a, b) => a.t - b.t);
  return out.filter((x) => x.text.length > 0);
}

export function getActiveLineIndex(lines, currentTime, offsetSec = 0) {
  const t = Math.max(0, Number(currentTime || 0) + Number(offsetSec || 0));
  if (!Array.isArray(lines) || lines.length === 0) return -1;

  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].t <= t) idx = i;
    else break;
  }
  return idx;
}