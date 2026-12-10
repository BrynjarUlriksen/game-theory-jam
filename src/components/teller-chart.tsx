import { playerName } from "@/config/players";

const COLORS = [
  "#ff303b", "#450d21", "#5d3b58", "#e0901b", "#2f7d6d",
  "#3a6ea5", "#a33b72", "#7a8b2e", "#8c5a3c", "#131313",
];

type Point = { meetingNumber: number; teller: Record<string, number> };

/** Cumulative teller per completed meeting, one line per player. */
export function TellerChart({ timeline, playerIds, large = false }: { timeline: Point[]; playerIds: string[]; large?: boolean }) {
  if (timeline.length === 0) {
    return null;
  }
  const points = [{ meetingNumber: 0, teller: {} as Record<string, number> }, ...timeline];
  const W = 640;
  const H = large ? 300 : 260;
  const pad = { l: 32, r: 90, t: 12, b: 28 };
  const max = Math.max(1, ...timeline.flatMap((p) => Object.values(p.teller)));
  const min = Math.min(0, ...timeline.flatMap((p) => Object.values(p.teller)));
  const x = (i: number) => pad.l + (i / Math.max(1, points.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b);
  const ticks = Array.from(new Set([min, Math.round((min + max) / 2), max]));

  const last = points[points.length - 1];
  const ordered = [...playerIds].sort((a, b) => (last.teller[b] ?? 0) - (last.teller[a] ?? 0));
  // Spread end labels so they do not overlap.
  const labelY: Record<string, number> = {};
  let prevY = -Infinity;
  for (const id of ordered) {
    const want = y(last.teller[id] ?? 0);
    const yy = Math.max(want, prevY + 12);
    labelY[id] = yy;
    prevY = yy;
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Poeng over tid">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#dacfd3" strokeDasharray="3 4" />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#643546">{t}</text>
        </g>
      ))}
      {points.map((p, i) => (
        <text key={p.meetingNumber} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#643546">
          {i === 0 ? "Start" : `#${p.meetingNumber}`}
        </text>
      ))}
      {playerIds.map((id) => {
        const color = COLORS[playerIds.indexOf(id) % COLORS.length];
        const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.teller[id] ?? 0).toFixed(1)}`).join(" ");
        return (
          <g key={id}>
            <path d={d} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={x(points.length - 1)} cy={y(last.teller[id] ?? 0)} r={3.5} fill={color} />
            <text x={W - pad.r + 8} y={labelY[id] + 4} fontSize="10" fill={color} fontWeight={600}>
              {playerName(id)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
