"use client";

import { useT } from "@/lib/useI18n";

/**
 * Schematic route map (SVG, no tiles, no map API). Positions are illustrative,
 * not geographic; it only draws the stops listed in data/mock-routes.json.
 */
export function RouteMap({
  stops,
  originStop,
  destinationStop,
}: {
  stops: string[];
  originStop: string;
  destinationStop: string;
}) {
  const t = useT();
  const W = 320;
  const H = 150;
  const n = stops.length;
  const pts = stops.map((_, i) => {
    const f = n === 1 ? 0.5 : i / (n - 1);
    return { x: 40 + f * (W - 80), y: H / 2 + (i % 2 === 0 ? -1 : 1) * 26 * Math.sin(Math.PI * f + 0.6) };
  });
  const oi = stops.indexOf(originStop);
  const di = stops.indexOf(destinationStop);
  const path = (from: number, to: number) =>
    pts
      .slice(Math.min(from, to), Math.max(from, to) + 1)
      .map((p, i, arr) => {
        if (i === 0) return `M ${p.x} ${p.y}`;
        const prev = arr[i - 1];
        const mx = (prev.x + p.x) / 2;
        return `C ${mx} ${prev.y - 30}, ${mx} ${p.y + 30}, ${p.x} ${p.y}`;
      })
      .join(" ");

  return (
    <figure className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={t.route.mapAria(stops.map(t.common.stop))}
        className="block w-full"
      >
        {/* Street grid */}
        <g stroke="#e2e8f0" strokeWidth={6}>
          {[30, 75, 120].map((y) => (
            <line key={`h${y}`} x1={0} y1={y} x2={W} y2={y + 8} />
          ))}
          {[60, 140, 210, 280].map((x) => (
            <line key={`v${x}`} x1={x} y1={0} x2={x - 14} y2={H} />
          ))}
        </g>
        <rect x={170} y={92} width={60} height={34} rx={6} fill="#dcfce7" opacity={0.7} />
        {/* Full route (faint) */}
        <path d={path(0, n - 1)} fill="none" stroke="#93c5fd" strokeWidth={4} strokeLinecap="round" strokeDasharray="2 8" />
        {/* Selected trip */}
        {oi >= 0 && di >= 0 && (
          <path d={path(oi, di)} fill="none" stroke="#1e40af" strokeWidth={4.5} strokeLinecap="round" />
        )}
        {pts.map((p, i) => {
          const isEnd = i === oi || i === di;
          return isEnd ? (
            <g key={stops[i]} transform={`translate(${p.x} ${p.y})`}>
              <path d="M0 0 C -9 -12 -9 -24 0 -24 C 9 -24 9 -12 0 0 Z" fill="#1e40af" />
              <circle cy={-17} r={3.5} fill="white" />
            </g>
          ) : (
            <circle key={stops[i]} cx={p.x} cy={p.y} r={4} fill="white" stroke="#1e40af" strokeWidth={2} />
          );
        })}
      </svg>
      <figcaption className="border-t border-slate-200 px-3 py-1.5 text-[10px] text-slate-500">
        {t.route.schematic}
      </figcaption>
    </figure>
  );
}
