/**
 * Shared presentational constants for Passenger and Redat views.
 * Labels live in lib/i18n.ts; this file only holds styling and drawing.
 */
import type { SeatIconName } from "@/components/SeatIcon";
import type { PaymentMethod, SeatStatus } from "@/lib/contracts";

/** Display order of payment methods. Labels: `t.method[id]`. */
export const PAYMENT_METHOD_IDS: readonly PaymentMethod[] = [
  "telebirr",
  "cbe_birr",
  "bank_qr", // shown as "Mobile Banking" / "ሞባይል ባንኪንግ"
  "cash",
];

/**
 * Redat seat colours per status. Cushion shows the state, backrest carries the
 * action. Tokens live in app/globals.css. Labels: `t.seatStatus[status]`.
 */
export const SEAT_STYLES: Record<
  SeatStatus,
  { ink: string; edge: string; cushion: string; back: string; backInk: string; icon: SeatIconName | null }
> = {
  empty: {
    ink: "text-slate-800",
    edge: "border-seat-outline",
    cushion: "border-seat-outline bg-seat-open",
    back: "bg-seat-open-back",
    backInk: "text-slate-800",
    icon: null,
  },
  pending: {
    ink: "text-amber-900",
    edge: "border-amber-700",
    cushion: "border-amber-700 bg-seat-pending",
    back: "bg-seat-pending-back",
    backInk: "text-amber-950",
    icon: "clock",
  },
  paid_digital: {
    ink: "text-emerald-900",
    edge: "border-seat-digital-back",
    cushion: "border-seat-digital-back bg-seat-digital",
    back: "bg-seat-digital-back",
    backInk: "text-white",
    icon: "phone",
  },
  paid_cash: {
    ink: "text-sky-900",
    edge: "border-seat-cash-back",
    cushion: "border-seat-cash-back bg-seat-cash",
    back: "bg-seat-cash-back",
    backInk: "text-white",
    icon: "cash",
  },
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
