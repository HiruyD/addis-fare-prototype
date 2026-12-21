/**
 * Shared presentational constants for Passenger and Redat views.
 * Labels live in lib/i18n.ts; this file only holds styling and drawing.
 */
import type { PaymentMethod, SeatStatus } from "@/lib/contracts";

/** Display order of payment methods. Labels: `t.method[id]`. */
export const PAYMENT_METHOD_IDS: readonly PaymentMethod[] = [
  "telebirr",
  "cbe_birr",
  "bank_qr", // shown as "Mobile Banking" / "ሞባይል ባንኪንግ"
  "cash",
];

/** Seat status colours. Labels: `t.seatStatus[status]`. */
export const SEAT_STYLES: Record<SeatStatus, { className: string; dot: string }> = {
  empty: { className: "border-slate-200 bg-white text-slate-400", dot: "bg-slate-300" },
  pending: { className: "border-amber-300 bg-amber-50 text-amber-900", dot: "bg-amber-400" },
  paid_digital: {
    className: "border-emerald-300 bg-emerald-50 text-emerald-900",
    dot: "bg-emerald-500",
  },
  paid_cash: { className: "border-sky-300 bg-sky-50 text-sky-900", dot: "bg-sky-500" },
};

/** Deterministic decorative "QR" for the mock Bank QR method. Not scannable. */
export function MockQR({
  seed,
  label,
  size = 132,
}: {
  seed: string;
  label: string;
  size?: number;
}) {
  const n = 21;
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const cells: boolean[] = [];
  for (let i = 0; i < n * n; i++) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    cells.push((h & 1) === 1);
  }
  const finder = (x: number, y: number) =>
    [
      [0, 0],
      [n - 7, 0],
      [0, n - 7],
    ].some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
  const finderOn = (x: number, y: number) => {
    const fx = x < 7 ? 0 : n - 7;
    const fy = y < 7 ? 0 : n - 7;
    const dx = x - fx;
    const dy = y - fy;
    const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
    return ring !== 2;
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox={`-1 -1 ${n + 2} ${n + 2}`}
      role="img"
      aria-label={label}
      className="rounded-md bg-white"
    >
      {cells.map((on, i) => {
        const x = i % n;
        const y = Math.floor(i / n);
        const fill = finder(x, y) ? finderOn(x, y) : on;
        return fill ? <rect key={i} x={x} y={y} width={1} height={1} fill="#0f172a" /> : null;
      })}
    </svg>
  );
}
