"use client";

import { MinibusCabin } from "@/components/MinibusCabin";
import { SeatIcon } from "@/components/SeatIcon";
import { SeatLegend } from "@/components/SeatLegend";
import { SEAT_STYLES } from "@/components/ui";
import { pendingAdjustment } from "@/lib/adjustments";
import type { FareIntent, SeatId, SeatState, SeatStatus } from "@/lib/contracts";
import { SEAT_IDS } from "@/lib/routes";
import { useT } from "@/lib/useI18n";

export type SeatAction =
  | { kind: "weraj"; seat: SeatState }
  | { kind: "accept_cash"; fare: FareIntent }
  | { kind: "walk_in"; seatId: SeatId }
  | { kind: "review"; seatId: SeatId };

const STATUS_ORDER: SeatStatus[] = ["empty", "pending", "paid_digital", "paid_cash"];

/** 15-seat minibus manifest; <MinibusCabin/> owns the shared seat positions. */
export function SeatManifest({
  taxiCode,
  seats,
  fareBySeat,
  onAction,
}: {
  taxiCode: string;
  seats: SeatState[];
  fareBySeat: Map<SeatId, FareIntent>;
  onAction: (a: SeatAction) => void;
}) {
  const t = useT();
  const byId = new Map(seats.map((s) => [s.seatId, s]));
  return (
    <div>
      <MinibusCabin
        variant="redat"
        frontLabel={t.manifest.front}
        countLabel={t.manifest.seatCount(SEAT_IDS.length)}
        driverLabel={t.manifest.driver}
        plate={taxiCode}
        renderSeat={(id) => {
          const seat = byId.get(id);
          return seat ? (
            <SeatTile seat={seat} fare={fareBySeat.get(id)} onAction={onAction} />
          ) : (
            <span aria-hidden />
          );
        }}
      />
      <SeatLegend
        className="mx-auto mt-3 max-w-140 px-1"
        items={STATUS_ORDER.map((k) => ({
          key: k,
          label: t.seatStatus[k],
          cushion: SEAT_STYLES[k].cushion,
          back: SEAT_STYLES[k].back,
        }))}
      />
    </div>
  );
}

/** Cushion = who is on the seat; backrest = what a tap does. */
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

  // Strong backrest = the Redat can act; pale and dashed = nothing to do yet.
  const back = pending
    ? "bg-seat-review-back text-white"
    : pendingDigital
      ? "bg-seat-waiting-back text-amber-900"
      : `${style.back} ${style.backInk}`;
  const dashed = pendingDigital && !pending ? "border-dashed" : "";

  return (
    <button
      type="button"
      disabled={!action}
      onClick={() => action && onAction(action)}
      aria-label={[t.common.seat(seat.seatId), t.seatStatus[seat.status], dest, badge, hint]
        .filter(Boolean)
        .join(". ")}
      className={`flex min-h-26 w-full min-w-0 flex-col text-left transition focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 enabled:hover:drop-shadow-md enabled:active:scale-[0.97] disabled:cursor-default ${style.ink}`}
    >
      <span
        className={`mx-0.5 flex w-[calc(100%-4px)] min-w-0 flex-1 flex-col gap-[3px] rounded-t-xl border-[1.5px] border-b-0 pb-1.5 pl-[5px] pr-1 pt-[7px] @min-[440px]:px-2.5 @min-[440px]:pb-2 @min-[440px]:pt-[9px] ${style.cushion} ${dashed}`}
      >
        <span className="flex items-center justify-between gap-1">
          <span className="text-lg font-bold leading-5 tabular-nums">{seat.seatId}</span>
          {style.icon && (
            <SeatIcon name={style.icon} className={pendingDigital ? "size-4 animate-pulse" : "size-4"} />
          )}
        </span>
        {dest ? (
          <span className="text-[11px] font-semibold leading-3.5 tracking-tight text-slate-950 [overflow-wrap:anywhere] @min-[440px]:text-xs">
            {dest}
          </span>
        ) : (
          <span className="text-[11px] leading-3.5 text-slate-600 [overflow-wrap:anywhere] @min-[440px]:text-xs">
            {t.seatStatus[seat.status]}
          </span>
        )}
        {badge && (
          <span
            className={`self-start rounded-md px-1 py-px text-[11px] font-bold leading-3.5 text-white [overflow-wrap:anywhere] ${
              pending?.type === "extension" ? "bg-violet-600" : "bg-rose-700"
            }`}
          >
            {badge}
          </span>
        )}
        {fare && seat.status !== "empty" && (
          <span className="mt-auto text-[11px] font-semibold leading-3.5 tabular-nums @min-[440px]:text-xs">
            {t.common.money(fare.amountETB)}
          </span>
        )}
      </span>
      <span
        className={`min-h-7 w-full rounded-b-[14px] rounded-t-md border-[1.5px] px-px pb-[7px] pt-[5px] text-center text-[11px] font-semibold leading-[13px] [overflow-wrap:anywhere] ${style.edge} ${back} ${dashed}`}
      >
        {hint}
      </span>
    </button>
  );
}
