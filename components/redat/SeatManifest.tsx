"use client";

import { SEAT_STYLES } from "@/components/ui";
import type { FareIntent, SeatId, SeatState, SeatStatus } from "@/lib/contracts";
import { SEAT_IDS, SEAT_ROWS } from "@/lib/routes";
import { useT } from "@/lib/useI18n";

export type SeatAction =
  | { kind: "weraj"; seat: SeatState }
  | { kind: "accept_cash"; fare: FareIntent }
  | { kind: "walk_in"; seatId: SeatId };

/**
 * 15-seat minibus manifest using the shared SEAT_ROWS layout:
 * driver + 1–2, rows of three, and a back row of four (12–15).
 */
export function SeatManifest({
  seats,
  fareBySeat,
  onAction,
}: {
  seats: SeatState[];
  fareBySeat: Map<SeatId, FareIntent>;
  onAction: (a: SeatAction) => void;
}) {
  const t = useT();
  const byId = new Map(seats.map((s) => [s.seatId, s]));
  return (
    <div className="rounded-3xl border-2 border-slate-300 bg-slate-100 p-2.5 sm:p-4">
      <div className="mb-3 flex items-center justify-between px-1 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
        <span>{t.manifest.front}</span>
        <span>{t.manifest.seatCount(SEAT_IDS.length)}</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
        {SEAT_ROWS.flat().map((cell, i) => {
          if (cell === null) return <span key={`aisle${i}`} aria-hidden />;
          if (cell === "driver")
            return (
              <div
                key="driver"
                className="grid min-h-24 place-items-center rounded-xl border border-dashed border-slate-300 text-xs font-medium text-slate-400"
              >
                {t.manifest.driver}
              </div>
            );
          const seat = byId.get(cell);
          if (!seat) return <span key={`missing${cell}`} aria-hidden />;
          return <SeatTile key={cell} seat={seat} fare={fareBySeat.get(cell)} onAction={onAction} />;
        })}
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
  const t = useT();
  const style = SEAT_STYLES[seat.status];
  const pendingCash = seat.status === "pending" && fare?.paymentMethod === "cash";
  const pendingDigital = seat.status === "pending" && !pendingCash;

  let hint = "";
  let action: SeatAction | null = null;
  if (seat.status === "paid_digital" || seat.status === "paid_cash") {
    hint = t.manifest.hintDropOff;
    action = { kind: "weraj", seat };
  } else if (pendingCash && fare) {
    hint = t.manifest.hintAccept;
    action = { kind: "accept_cash", fare };
  } else if (seat.status === "empty") {
    hint = t.manifest.hintWalkIn;
    action = { kind: "walk_in", seatId: seat.seatId };
  } else if (pendingDigital) {
    hint = t.manifest.hintAwaiting;
  }

  const dest = seat.destinationStop ? t.common.stop(seat.destinationStop) : null;

  return (
    <button
      type="button"
      disabled={!action}
      onClick={() => action && onAction(action)}
      aria-label={[t.common.seat(seat.seatId), t.seatStatus[seat.status], dest, hint]
        .filter(Boolean)
        .join(". ")}
      className={`group relative flex min-h-24 min-w-0 flex-col justify-between rounded-xl border-2 p-1.5 text-left transition active:scale-[0.97] disabled:cursor-default sm:p-2 ${style.className} ${
        action ? "hover:shadow-md" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="text-lg font-bold tabular-nums leading-none">{seat.seatId}</span>
        <span className={`mt-0.5 size-2.5 shrink-0 rounded-full ${style.dot} ${pendingDigital ? "animate-pulse" : ""}`} />
      </div>
      {dest ? (
        <span className="mt-1 rounded-md bg-white/70 px-1 py-0.5 text-[10px] font-semibold leading-tight text-slate-800 [overflow-wrap:anywhere] sm:text-[11px]">
          {dest}
        </span>
      ) : (
        <span className="mt-1 text-[11px] leading-tight [overflow-wrap:anywhere]">{t.seatStatus[seat.status]}</span>
      )}
      <span className="mt-1 text-[10px] font-medium leading-tight opacity-80">{hint}</span>
      {fare && seat.status !== "empty" && (
        <span className="text-[10px] font-semibold tabular-nums opacity-80">
          {t.common.money(fare.amountETB)}
        </span>
      )}
    </button>
  );
}

function Legend() {
  const t = useT();
  const order: SeatStatus[] = ["empty", "pending", "paid_digital", "paid_cash"];
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 px-1 text-[11px] text-slate-600">
      {order.map((k) => (
        <li key={k} className="flex items-center gap-1.5">
          <span className={`size-2.5 rounded-full ${SEAT_STYLES[k].dot}`} />
          {t.seatStatus[k]}
        </li>
      ))}
    </ul>
  );
}
