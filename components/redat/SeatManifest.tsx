"use client";

import { MinibusCabin } from "@/components/MinibusCabin";
import { SeatIcon } from "@/components/SeatIcon";
import { SeatLegend } from "@/components/SeatLegend";
import { SEAT_STYLES } from "@/components/ui";
import { pendingAdjustment } from "@/lib/adjustments";
import type { BonusSeatId, FareIntent, SeatId, SeatState, SeatStatus } from "@/lib/contracts";
import { BASE_SEAT_IDS } from "@/lib/routes";
import { useT } from "@/lib/useI18n";

export type SeatAction =
  | { kind: "weraj"; seat: SeatState }
  | { kind: "accept_cash"; fare: FareIntent }
  | { kind: "walk_in"; seatId: SeatId }
  | { kind: "review"; seatId: SeatId }
  | { kind: "reveal_bonus"; seatId: BonusSeatId }
  | { kind: "hide_bonus"; seatId: BonusSeatId };

const STATUS_ORDER: SeatStatus[] = ["empty", "pending", "paid_digital", "paid_cash"];

/**
 * 15-seat minibus manifest plus optional bonus seats B1 / B2 in the aisle.
 * <MinibusCabin/> owns the shared seat positions.
 */
export function SeatManifest({
  taxiCode,
  seats,
  bonusVisible,
  fareBySeat,
  onAction,
}: {
  taxiCode: string;
  seats: SeatState[];
  bonusVisible: BonusSeatId[];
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
        countLabel={t.manifest.seatCount(BASE_SEAT_IDS.length + bonusVisible.length)}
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
        renderBonus={(id, facing) => {
          const label = t.common.seatLabel(id);
          if (!bonusVisible.includes(id)) {
            // Hidden: a faint dashed ghost in the aisle. Tap to reveal.
            return (
              <button
                type="button"
                onClick={() => onAction({ kind: "reveal_bonus", seatId: id })}
                aria-label={t.bonus.reveal(label)}
                className="flex h-full min-h-26 w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border-[1.5px] border-dashed border-slate-400/70 bg-white/40 px-1 text-center text-slate-500 transition hover:border-amber-600 hover:bg-amber-50/70 hover:text-amber-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <span className="text-base font-bold leading-5">+ {label}</span>
                <span className="text-[11px] font-medium leading-3.5 [overflow-wrap:anywhere]">{t.bonus.hintReveal}</span>
              </button>
            );
          }
          const seat = byId.get(id);
          if (!seat) return null;
          return (
            <div className="relative grid">
              <SeatTile seat={seat} fare={fareBySeat.get(id)} onAction={onAction} bonus={{ id, facing }} />
              {seat.status !== "empty" && (
                // In use: taps do the normal seat action; this asks to hide (and is refused).
                <button
                  type="button"
                  onClick={() => onAction({ kind: "hide_bonus", seatId: id })}
                  aria-label={t.bonus.hide(label)}
                  className="absolute -right-1.5 -top-1.5 z-10 grid size-6 place-items-center rounded-full border border-slate-300 bg-white text-sm font-bold leading-none text-slate-600 shadow-sm hover:text-slate-950"
                >
                  ×
                </button>
              )}
            </div>
          );
        }}
      />
      <SeatLegend
        className="mx-auto mt-3 max-w-140 px-1"
        items={[
          ...STATUS_ORDER.map((k) => ({
            key: k,
            label: t.seatStatus[k],
            cushion: SEAT_STYLES[k].cushion,
            back: SEAT_STYLES[k].back,
          })),
          { key: "bonus", label: t.bonus.name, cushion: "border-dashed border-amber-600 bg-amber-50", back: "bg-amber-200" },
        ]}
      />
    </div>
  );
}

/** Cushion = who is on the seat; backrest = what a tap does. */
function SeatTile({
  seat,
  fare,
  onAction,
  bonus,
}: {
  seat: SeatState;
  fare: FareIntent | undefined;
  onAction: (a: SeatAction) => void;
  /** Set for B1 / B2: dashed amber look; an empty one hides on tap. */
  bonus?: { id: BonusSeatId; facing: "forward" | "backward" };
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
  } else if (seat.status === "empty" && bonus) {
    // Empty bonus seat: tapping hides it again (walk-ins use the drawer).
    hint = t.bonus.hintHide;
    action = { kind: "hide_bonus", seatId: bonus.id };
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
  const dashed = (pendingDigital && !pending) || bonus ? "border-dashed" : "";
  // Empty bonus seats get an amber tint so they stand out from seats 1–15.
  const bonusTint = bonus && seat.status === "empty";
  // Backward-facing seat: turn cushion + backrest 180°, keep text upright.
  const turned = bonus?.facing === "backward";

  return (
    <button
      type="button"
      disabled={!action}
      onClick={() => action && onAction(action)}
      data-facing={bonus?.facing}
      aria-label={[bonus ? t.bonus.name : null, t.common.seat(seat.seatId), t.seatStatus[seat.status], dest, badge, hint]
        .filter(Boolean)
        .join(". ")}
      className={`flex min-h-26 w-full min-w-0 flex-col text-left transition focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 enabled:hover:drop-shadow-md enabled:active:scale-[0.97] disabled:cursor-default ${turned ? "rotate-180" : ""} ${bonusTint ? "text-amber-950" : style.ink}`}
    >
      <span
        className={`mx-0.5 flex w-[calc(100%-4px)] min-w-0 flex-1 flex-col rounded-t-xl border-[1.5px] border-b-0 pb-1.5 pl-[5px] pr-1 pt-[7px] @min-[440px]:px-2.5 @min-[440px]:pb-2 @min-[440px]:pt-[9px] ${bonusTint ? "border-amber-600 bg-amber-50" : style.cushion} ${dashed}`}
      >
        <span className={`flex min-w-0 flex-1 flex-col gap-[3px] ${turned ? "rotate-180" : ""}`}>
          <span className="flex items-center justify-between gap-1">
            <span className="whitespace-nowrap text-lg font-bold leading-5 tabular-nums">{t.common.seatLabel(seat.seatId)}</span>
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
              {bonus && seat.status === "empty" ? t.bonus.name : t.seatStatus[seat.status]}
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
      </span>
      <span
        className={`min-h-7 w-full rounded-b-[14px] rounded-t-md border-[1.5px] px-px pb-[7px] pt-[5px] text-center text-[11px] font-semibold leading-[13px] [overflow-wrap:anywhere] ${bonusTint ? "border-amber-600 bg-amber-200 text-amber-950" : `${style.edge} ${back}`} ${dashed}`}
      >
        <span className={`block ${turned ? "rotate-180" : ""}`}>{hint}</span>
      </span>
    </button>
  );
}
