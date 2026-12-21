"use client";

import { SEAT_STYLES } from "@/components/ui";
import type { FareIntent, SeatId, SeatState } from "@/lib/contracts";
import { formatETB } from "@/lib/format";

/**
 * 14-seat minibus manifest. Rows mirror a typical Addis minibus:
 * driver + 2 front seats, then four rows of three.
 */
const LAYOUT: (SeatId | "driver")[][] = [
  ["driver", 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [9, 10, 11],
  [12, 13, 14],
];

export type SeatAction =
  | { kind: "weraj"; seat: SeatState }
  | { kind: "accept_cash"; fare: FareIntent }
  | { kind: "walk_in"; seatId: SeatId };

export function SeatManifest({
  seats,
  fareBySeat,
  onAction,
}: {
  seats: SeatState[];
  fareBySeat: Map<SeatId, FareIntent>;
  onAction: (a: SeatAction) => void;
}) {
  const byId = new Map(seats.map((s) => [s.seatId, s]));
  return (
    <div className="rounded-3xl border-2 border-slate-300 bg-slate-100 p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between px-1 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
        <span>Front</span>
        <span>14 seats</span>
      </div>
      <div className="grid gap-2">
        {LAYOUT.map((row, i) => (
          <div key={i} className="grid grid-cols-3 gap-2">
            {row.map((cell) =>
              cell === "driver" ? (
                <div
                  key="driver"
                  className="grid place-items-center rounded-xl border border-dashed border-slate-300 text-xs font-medium text-slate-400"
                >
                  Driver · ሹፌር
                </div>
              ) : (
                <SeatTile
                  key={cell}
                  seat={byId.get(cell)!}
                  fare={fareBySeat.get(cell)}
                  onAction={onAction}
                />
              ),
            )}
          </div>
        ))}
      </div>
      <Legend />
    </div>
  );
}

function SeatTile({
  seat,
  fare,
  onAction,
}: {
  seat: SeatState;
  fare: FareIntent | undefined;
  onAction: (a: SeatAction) => void;
}) {
  const style = SEAT_STYLES[seat.status];
  const pendingCash = seat.status === "pending" && fare?.paymentMethod === "cash";
  const pendingDigital = seat.status === "pending" && !pendingCash;

  let hint = "";
  let action: SeatAction | null = null;
  if (seat.status === "paid_digital" || seat.status === "paid_cash") {
    hint = "Tap · Weraj";
    action = { kind: "weraj", seat };
  } else if (pendingCash && fare) {
    hint = "Tap · accept cash";
    action = { kind: "accept_cash", fare };
  } else if (seat.status === "empty") {
    hint = "+ cash fare";
    action = { kind: "walk_in", seatId: seat.seatId };
  } else if (pendingDigital) {
    hint = "Awaiting payment…";
  }

  return (
    <button
      type="button"
      disabled={!action}
      onClick={() => action && onAction(action)}
      aria-label={`Seat ${seat.seatId}, ${style.label}${seat.destinationStop ? `, to ${seat.destinationStop}` : ""}. ${hint}`}
      className={`group relative flex min-h-24 flex-col justify-between rounded-xl border-2 p-2 text-left transition active:scale-[0.97] disabled:cursor-default ${style.className} ${
        action ? "hover:shadow-md" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="text-lg font-bold tabular-nums leading-none">{seat.seatId}</span>
        <span className={`mt-0.5 size-2.5 rounded-full ${style.dot} ${pendingDigital ? "animate-pulse" : ""}`} />
      </div>
      {seat.destinationStop ? (
        <span className="mt-1 truncate rounded-md bg-white/70 px-1.5 py-0.5 text-[11px] font-semibold text-slate-800">
          {seat.destinationStop}
        </span>
      ) : (
        <span className="mt-1 text-[11px]">{style.amharic}</span>
      )}
      <span className="mt-1 flex items-center justify-between text-[10px] font-medium opacity-80">
        <span>{hint}</span>
        {fare && seat.status !== "empty" && <span className="tabular-nums">{formatETB(fare.amountETB)}</span>}
      </span>
    </button>
  );
}

function Legend() {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 px-1 text-[11px] text-slate-600">
      {(Object.keys(SEAT_STYLES) as (keyof typeof SEAT_STYLES)[]).map((k) => (
        <li key={k} className="flex items-center gap-1.5">
          <span className={`size-2.5 rounded-full ${SEAT_STYLES[k].dot}`} />
          {SEAT_STYLES[k].label}
          <span className="font-mono text-slate-400">{k}</span>
        </li>
      ))}
    </ul>
  );
}
