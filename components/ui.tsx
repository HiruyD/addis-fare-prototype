/** Small presentational primitives shared by Passenger and Weyala views. */
import type { ReactNode } from "react";
import type { PaymentMethod, SeatStatus } from "@/lib/contracts";

export function Card({
  title,
  step,
  aside,
  children,
  className = "",
}: {
  title: string;
  step?: number;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
          {step !== undefined && (
            <span className="grid size-6 place-items-center rounded-full bg-slate-950 text-xs text-white">
              {step}
            </span>
          )}
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  hint: string;
  swatch: string;
}[] = [
  { id: "telebirr", label: "Telebirr", hint: "Mobile wallet", swatch: "bg-sky-500" },
  { id: "cbe_birr", label: "CBE Birr", hint: "CBE mobile wallet", swatch: "bg-violet-600" },
  // The mockup's "Mobile Banking" maps to the contract's `bank_qr` method.
  { id: "bank_qr", label: "Mobile Banking", hint: "Bank app · QR", swatch: "bg-slate-800" },
  { id: "cash", label: "Cash", hint: "Change sent digitally", swatch: "bg-emerald-600" },
];

export function methodLabel(m: PaymentMethod): string {
  return PAYMENT_METHODS.find((p) => p.id === m)?.label ?? m;
}

export const SEAT_STYLES: Record<
  SeatStatus,
  { label: string; amharic: string; className: string; dot: string }
> = {
  empty: {
    label: "Empty",
    amharic: "ባዶ",
    className: "border-slate-200 bg-white text-slate-400",
    dot: "bg-slate-300",
  },
  pending: {
    label: "Pending",
    amharic: "በመጠባበቅ",
    className: "border-amber-300 bg-amber-50 text-amber-900",
    dot: "bg-amber-400",
  },
  paid_digital: {
    label: "Paid · digital",
    amharic: "ዲጂታል",
    className: "border-emerald-300 bg-emerald-50 text-emerald-900",
    dot: "bg-emerald-500",
  },
  paid_cash: {
    label: "Paid · cash",
    amharic: "ጥሬ ገንዘብ",
    className: "border-sky-300 bg-sky-50 text-sky-900",
    dot: "bg-sky-500",
  },
};

/** Deterministic decorative "QR" for the mock Bank QR method. Not scannable. */
export function MockQR({ seed, size = 132 }: { seed: string; size?: number }) {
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
      aria-label="Mock bank QR code (not scannable)"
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
