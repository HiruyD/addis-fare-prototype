"use client";

import { SEAT_STYLES } from "@/components/ui";
import { pendingAdjustment } from "@/lib/adjustments";
import type { FareIntent, SeatId, SeatState, SeatStatus } from "@/lib/contracts";
import { SEAT_BODY_ROWS, SEAT_IDS, SEAT_TOP_ROW } from "@/lib/routes";
import { useT } from "@/lib/useI18n";

export type SeatAction =
  | { kind: "weraj"; seat: SeatState }
  | { kind: "accept_cash"; fare: FareIntent }
  | { kind: "walk_in"; seatId: SeatId }
  | { kind: "review"; seatId: SeatId };

/**
 * 15-seat minibus manifest using the shared layout (SEAT_TOP_ROW +
 * SEAT_BODY_ROWS): driver + 1–2, rows of three, and a back row of four.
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
      <div className="flex flex-col gap-1.5 sm:gap-2">
        {/* Top row: Driver, 1, 2 in three equal 1fr tracks, with a 16px
            spacer after the driver and 8px between seats 1 and 2. */}
        <div className="grid grid-cols-[minmax(0,1fr)_1rem_minmax(0,1fr)_0.5rem_minmax(0,1fr)]">
          <div className="grid min-h-24 place-items-center rounded-xl border border-dashed border-slate-300 text-xs font-medium text-slate-400">
            {t.manifest.driver}
          </div>
          {[SEAT_TOP_ROW[1], SEAT_TOP_ROW[2]].map((id, i) => {
            const seat = byId.get(id);
            return [
              <span key={`spacer${i}`} aria-hidden />,
              seat ? <SeatTile key={id} seat={seat} fare={fareBySeat.get(id)} onAction={onAction} /> : <span key={id} />,
            ];
          })}
        </div>

        {/* Rows 2–5 (3–5, 6–8, 9–11, 12–15): unchanged 4-column grid. */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {SEAT_BODY_ROWS.flat().map((cell, i) => {
            if (cell === null) return <span key={`aisle${i}`} aria-hidden />;
            const seat = byId.get(cell);
            if (!seat) return <span key={`missing${cell}`} aria-hidden />;
            return <SeatTile key={cell} seat={seat} fare={fareBySeat.get(cell)} onAction={onAction} />;
          })}
        </div>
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

  const pending = fare && seat.status !== "empty" ? pendingAdjustment(fare) : undefined;

  let hint = "";
  let action: SeatAction | null = null;
  if (pending) {
    // A pending extension / refund takes priority over drop-off.
    hint = t.review.hint;
    action = { kind: "review", seatId: seat.seatId };
  } else if (seat.status === "paid_digital" || seat.status === "paid_cash") {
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
  const badge = pending
    ? pending.type === "extension"
      ? t.review.badgeExtension(t.common.money(pending.amountDeltaETB))
      : t.review.badgeRefund(t.common.money(-pending.amountDeltaETB))
    : null;

  return (
    <button
      type="button"
      disabled={!action}
      onClick={() => action && onAction(action)}
      aria-label={[t.common.seat(seat.seatId), t.seatStatus[seat.status], dest, badge, hint]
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
      {badge && (
        <span
          className={`mt-1 rounded-md px-1 py-0.5 text-[10px] font-bold leading-tight text-white [overflow-wrap:anywhere] ${
            pending?.type === "extension" ? "bg-violet-600" : "bg-rose-600"
          }`}
        >
          {badge}
        </span>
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
