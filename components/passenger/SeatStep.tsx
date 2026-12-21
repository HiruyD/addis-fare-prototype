"use client";

import type { SeatId, SeatState } from "@/lib/contracts";
import { formatETB } from "@/lib/format";

/**
 * Seat rows for a 14-seat minibus (SPEC.md: seatId 1–14). The mockup shows a
 * 15th seat; the shared contract caps seats at 14, so the back row is 12–14.
 * Column 4 is the aisle/door side.
 */
const ROWS: (SeatId | "driver" | null)[][] = [
  ["driver", null, 1, 2],
  [3, 4, 5, null],
  [6, 7, 8, null],
  [9, 10, 11, null],
  [12, 13, 14, null],
];

/** Step 03: full-screen multi-select seat map. */
export function SeatStep({
  taxiCode,
  fareETB,
  seats,
  selected,
  onToggle,
}: {
  taxiCode: string;
  fareETB: number | null;
  seats: SeatState[];
  selected: SeatId[];
  onToggle: (id: SeatId) => void;
}) {
  const occupied = new Set(seats.filter((s) => s.status !== "empty").map((s) => s.seatId));
  const total = fareETB !== null ? fareETB * selected.length : null;

  return (
    <div className="flex min-h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-center">
        <h2 className="text-base font-semibold text-slate-950">Select Your Seats</h2>
        <p className="text-xs text-slate-500">
          Taxi <span className="font-mono">{taxiCode}</span>
          {fareETB !== null && <> · {formatETB(fareETB)} / seat</>}
        </p>
      </div>

      <div className="mx-auto mt-4 w-full max-w-[17rem] flex-1 rounded-[1.75rem] border-2 border-slate-300 bg-slate-50 p-3">
        <div className="grid grid-cols-4 gap-2.5">
          {ROWS.flat().map((cell, i) => {
            if (cell === null) return <span key={`gap${i}`} aria-hidden />;
            if (cell === "driver")
              return (
                <span
                  key="driver"
                  className="grid aspect-square place-items-center rounded-xl border border-slate-300 bg-slate-200/70 text-[10px] font-medium text-slate-500"
                >
                  <SteeringIcon />
                  Driver
                </span>
              );
            const taken = occupied.has(cell);
            const isSel = selected.includes(cell);
            return (
              <button
                key={cell}
                type="button"
                disabled={taken}
                onClick={() => onToggle(cell)}
                aria-pressed={isSel}
                aria-label={`Seat ${cell}${taken ? ", occupied" : isSel ? ", selected" : ", available"}`}
                className={`relative aspect-square rounded-xl border-2 border-b-[5px] text-base font-semibold tabular-nums transition active:translate-y-px ${
                  taken
                    ? "cursor-not-allowed border-slate-200 bg-slate-200 text-slate-400"
                    : isSel
                      ? "border-blue-900 bg-blue-700 text-white"
                      : "border-slate-300 bg-white text-slate-800 hover:border-blue-400"
                }`}
              >
                {cell}
                {isSel && (
                  <span className="absolute -right-1.5 -top-1.5 grid size-4 place-items-center rounded-full bg-white text-[10px] text-blue-800 ring-2 ring-blue-700">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <ul className="mt-4 flex justify-center gap-4 text-xs text-slate-600">
        <Legend className="border-slate-300 bg-white" label="Available" />
        <Legend className="border-blue-900 bg-blue-700" label="Selected" />
        <Legend className="border-slate-200 bg-slate-200" label="Occupied" />
      </ul>
      <p className="mt-2 text-center text-sm font-medium text-slate-800" aria-live="polite">
        {selected.length === 0
          ? "Tap one or more seats"
          : `${selected.length} seat${selected.length > 1 ? "s" : ""} selected${
              total !== null ? ` (${formatETB(total)})` : ""
            }`}
      </p>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span className={`size-3.5 rounded border-2 ${className}`} aria-hidden />
      {label}
    </li>
  );
}

function SteeringIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2" />
      <path d="M3.5 10h17M12 14v7" />
    </svg>
  );
}
