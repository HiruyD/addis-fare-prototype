"use client";

import type { SeatId, SeatState } from "@/lib/contracts";
import { SEAT_BODY_ROWS, SEAT_TOP_ROW } from "@/lib/routes";
import { useT } from "@/lib/useI18n";

/** Step 03: full-screen multi-select seat map (15 seats, back row of 4). */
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
  const t = useT();
  const occupied = new Set(seats.filter((s) => s.status !== "empty").map((s) => s.seatId));
  const total = fareETB !== null ? fareETB * selected.length : null;

  function seatButton(cell: SeatId, shape: string) {
    const taken = occupied.has(cell);
    const isSel = selected.includes(cell);
    const state = taken ? t.seats.occupied : isSel ? t.seats.selected : t.seats.available;
    return (
      <button
        key={cell}
        type="button"
        disabled={taken}
        onClick={() => onToggle(cell)}
        aria-pressed={isSel}
        aria-label={t.seats.seatAria(cell, state)}
        className={`relative ${shape} rounded-xl border-2 border-b-[5px] text-base font-semibold tabular-nums transition active:translate-y-px ${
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
  }

  return (
    <div className="flex min-h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-center">
        <h2 className="text-base font-semibold text-slate-950">{t.seats.title}</h2>
        <p className="text-xs text-slate-500">
          {t.seats.taxi(taxiCode)}
          {fareETB !== null && <> · {t.seats.perSeat(t.common.money(fareETB))}</>}
        </p>
      </div>

      <div className="mx-auto mt-4 w-full max-w-[17rem] flex-1 rounded-[1.75rem] border-2 border-slate-300 bg-slate-50 p-3">
        <div className="@container flex flex-col gap-2.5">
          {/* Top row: Driver, 1, 2 in three equal 1fr tracks, with a 16px
              spacer after the driver and 8px between seats 1 and 2. Height
              matches one body seat: (container width − 3 × 10px gaps) / 4. */}
          <div className="grid h-[calc((100cqw-30px)/4)] grid-cols-[minmax(0,1fr)_1rem_minmax(0,1fr)_0.5rem_minmax(0,1fr)]">
            <span className="grid place-items-center rounded-xl border border-slate-300 bg-slate-200/70 text-[10px] font-medium leading-tight text-slate-500">
              <SteeringIcon />
              {t.seats.driver}
            </span>
            <span aria-hidden />
            {seatButton(SEAT_TOP_ROW[1], "")}
            <span aria-hidden />
            {seatButton(SEAT_TOP_ROW[2], "")}
          </div>

          {/* Rows 2–5 (3–5, 6–8, 9–11, 12–15): unchanged 4-column grid. */}
          <div className="grid grid-cols-4 gap-2.5">
            {SEAT_BODY_ROWS.flat().map((cell, i) =>
              cell === null ? <span key={`gap${i}`} aria-hidden /> : seatButton(cell, "aspect-square"),
            )}
          </div>
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-600">
        <Legend className="border-slate-300 bg-white" label={t.seats.available} />
        <Legend className="border-blue-900 bg-blue-700" label={t.seats.selected} />
        <Legend className="border-slate-200 bg-slate-200" label={t.seats.occupied} />
      </ul>
      <p className="mt-2 text-center text-sm font-medium text-slate-800" aria-live="polite">
        {selected.length === 0
          ? t.seats.tapSeats
          : t.seats.selectedCount(selected.length, total !== null ? t.common.money(total) : "—")}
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
