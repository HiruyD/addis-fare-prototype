"use client";

import type { BonusSeatId, SeatId, SeatState } from "@/lib/contracts";
import { MinibusCabin } from "@/components/MinibusCabin";
import { SeatIcon } from "@/components/SeatIcon";
import { SeatLegend } from "@/components/SeatLegend";
import { useT } from "@/lib/useI18n";

const LOOK = {
  available: {
    ink: "text-slate-800",
    cushion: "border-seat-outline bg-seat-open group-hover:border-blue-700",
    back: "border-seat-outline bg-seat-open-back group-hover:border-blue-700",
  },
  selected: {
    ink: "text-white",
    cushion: "border-seat-selected-back bg-seat-selected",
    back: "border-seat-selected-back bg-seat-selected-back",
  },
  occupied: {
    ink: "text-slate-700",
    cushion: "border-slate-300 bg-seat-taken",
    back: "border-slate-300 bg-seat-taken-back",
  },
} as const;

/** Bonus seats (B1 / B2) keep a dashed amber outline so they read as extra. */
const BONUS_LOOK = {
  available: {
    ink: "text-amber-950",
    cushion: "border-dashed border-amber-600 bg-amber-50 group-hover:border-blue-700",
    back: "border-dashed border-amber-600 bg-amber-200 group-hover:border-blue-700",
  },
  selected: {
    ink: "text-white",
    cushion: "border-dashed border-amber-300 bg-seat-selected",
    back: "border-dashed border-amber-300 bg-seat-selected-back",
  },
  occupied: {
    ink: "text-slate-700",
    cushion: "border-dashed border-slate-400 bg-seat-taken",
    back: "border-dashed border-slate-400 bg-seat-taken-back",
  },
} as const;

const LEGEND = {
  available: { cushion: "border-seat-outline bg-seat-open", back: "bg-seat-open-back" },
  selected: { cushion: "border-seat-selected-back bg-seat-selected", back: "bg-seat-selected-back" },
  occupied: { cushion: "border-slate-300 bg-seat-taken", back: "bg-seat-taken-back" },
} as const;

/** Step 03: full-screen multi-select seat map (15 seats, back row of 4). */
export function SeatStep({
  taxiCode,
  fareETB,
  seats,
  bonusVisible,
  selected,
  onToggle,
}: {
  taxiCode: string;
  fareETB: number | null;
  seats: SeatState[];
  /** Bonus seats the Redat has revealed; hidden ones are not drawn. */
  bonusVisible: BonusSeatId[];
  selected: SeatId[];
  onToggle: (id: SeatId) => void;
}) {
  const t = useT();
  const occupied = new Set(seats.filter((s) => s.status !== "empty").map((s) => s.seatId));
  const total = fareETB !== null ? fareETB * selected.length : null;

  function seatButton(id: SeatId, bonus?: { facing: "forward" | "backward" }) {
    const state = occupied.has(id) ? "occupied" : selected.includes(id) ? "selected" : "available";
    const look = bonus ? BONUS_LOOK[state] : LOOK[state];
    // Backward-facing seat: turn cushion + backrest 180°, keep the label upright.
    const turned = bonus?.facing === "backward";
    return (
      <button
        type="button"
        disabled={state === "occupied"}
        onClick={() => onToggle(id)}
        aria-pressed={state === "selected"}
        aria-label={t.seats.seatAria(id, t.seats[state])}
        data-facing={bonus?.facing}
        className={`group flex h-full w-full min-w-0 flex-col transition focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 enabled:active:scale-[0.97] disabled:cursor-not-allowed ${turned ? "rotate-180" : ""} ${look.ink}`}
      >
        <span
          className={`relative mx-0.5 flex w-[calc(100%-4px)] flex-1 items-center justify-center gap-0.5 rounded-t-xl border-[1.5px] border-b-0 transition-colors ${look.cushion}`}
        >
          {state === "occupied" && <RiderFromAbove />}
          <span className={`relative flex items-center gap-0.5 ${turned ? "rotate-180" : ""}`}>
            <span
              className={`tabular-nums whitespace-nowrap ${state === "occupied" ? "text-sm font-semibold" : bonus ? "text-base font-bold leading-5" : "text-lg font-bold leading-5"}`}
            >
              {t.common.seatLabel(id)}
            </span>
            {state === "selected" && <SeatIcon name="check" className="size-3.5" strokeWidth={3.2} />}
          </span>
        </span>
        <span
          className={`h-[13px] w-full rounded-b-[14px] rounded-t-md border-[1.5px] transition-colors ${look.back}`}
        />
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

      <div className="mt-3 flex-1">
        <MinibusCabin
          variant="passenger"
          frontLabel={t.manifest.front}
          driverLabel={t.seats.driver}
          plate={taxiCode}
          renderSeat={(id) => seatButton(id)}
          renderBonus={(id, facing) => (bonusVisible.includes(id) ? seatButton(id, { facing }) : null)}
        />
      </div>

      <SeatLegend
        className="mt-3 justify-center"
        items={[
          ...(["available", "selected", "occupied"] as const).map((k) => ({
            key: k,
            label: t.seats[k],
            cushion: LEGEND[k].cushion,
            back: LEGEND[k].back,
          })),
          ...(bonusVisible.length > 0
            ? [{ key: "bonus", label: t.bonus.name, cushion: "border-dashed border-amber-600 bg-amber-50", back: "bg-amber-200" }]
            : []),
        ]}
      />
      <p className="mt-1.5 text-center text-sm font-medium text-slate-800" aria-live="polite">
        {selected.length === 0
          ? t.seats.tapSeats
          : t.seats.selectedCount(selected.length, total !== null ? t.common.money(total) : "—")}
      </p>
    </div>
  );
}

/** A taken seat shows a rider from above, so it never relies on colour alone. */
function RiderFromAbove() {
  return (
    <svg
      viewBox="0 0 40 32"
      className="absolute inset-x-0 bottom-0 mx-auto max-h-[96%] w-[86%] fill-seat-taken-back"
      aria-hidden
    >
      <path d="M3 24c0-8 7-12 17-12s17 4 17 12c0 3-2 5-5 5H8c-3 0-5-2-5-5Z" />
      <circle cx="20" cy="13" r="9" className="stroke-seat-taken" strokeWidth={2} />
    </svg>
  );
}
