import type { ReactNode } from "react";
import type { BonusSeatId, SeatId } from "@/lib/contracts";
import { BONUS_SEAT_SLOTS, SEAT_BODY_ROWS, SEAT_TOP_ROW } from "@/lib/routes";
import { SeatIcon } from "./SeatIcon";

type Variant = "passenger" | "redat";

/** Shell sizing per view. Seat order and grid tracks are the same for both. */
const FRAME: Record<Variant, string> = { passenger: "max-w-72", redat: "max-w-140" };
const CABIN: Record<Variant, string> = {
  passenger: "gap-2.5 px-2 pb-2",
  redat: "gap-1.5 px-1.5 pb-1.5 @min-[480px]:gap-2",
};
/** Passenger seats are square, so the top row matches one body seat's height. */
const TOP_ROW: Record<Variant, string> = {
  passenger: "h-[calc((100cqw-30px)/4)]",
  redat: "",
};
const BODY: Record<Variant, string> = {
  passenger: "gap-2.5",
  redat: "gap-1.5 @min-[480px]:gap-2",
};
const DRIVER_BACK: Record<Variant, string> = {
  passenger: "leading-[15px]",
  redat: "min-h-7 pb-[7px] pt-[5px] leading-4",
};
/** Pulls side glass and the door out of the cabin padding into the shell wall. */
const WALL_RIGHT: Record<Variant, string> = { passenger: "-right-[19px]", redat: "-right-[17px]" };
const DOOR_RIGHT: Record<Variant, string> = { passenger: "-right-[21px]", redat: "-right-[19px]" };

/** Aisle: column 4 of every row whose last cell is `null`. */
const AISLE_ROWS = SEAT_BODY_ROWS.filter((row) => row[3] === null).length;

/**
 * The minibus from above with its roof cut away, shared by the Passenger seat
 * picker and the Redat manifest. It owns the bodywork and the fixed seat
 * positions (SEAT_TOP_ROW + SEAT_BODY_ROWS); each view only draws its seats.
 * The bodywork is decorative and hidden from assistive tech.
 */
export function MinibusCabin({
  variant,
  frontLabel,
  countLabel,
  driverLabel,
  plate,
  renderSeat,
  renderBonus,
}: {
  variant: Variant;
  frontLabel: string;
  countLabel?: string;
  driverLabel: string;
  plate?: string;
  renderSeat: (id: SeatId) => ReactNode;
  /**
   * Draws a bonus seat (B1 / B2) over its aisle cell, or returns `null` to
   * leave the aisle empty. B1 faces backward; B2 faces forward.
   */
  renderBonus?: (id: BonusSeatId, facing: "forward" | "backward") => ReactNode;
}) {
  const [, seatOne, seatTwo] = SEAT_TOP_ROW;
  return (
    <div
      className={`@container relative mx-auto w-full rounded-b-[26px] rounded-t-[56px_48px] bg-van-body ${FRAME[variant]}`}
    >
      {/* Mirrors */}
      <span className="absolute -left-[7px] top-[46px] h-6 w-2 rounded-l-lg bg-van-body-shade" aria-hidden />
      <span className="absolute -right-[7px] top-[46px] h-6 w-2 rounded-r-lg bg-van-body-shade" aria-hidden />

      {/* Nose: headlights, labels, windscreen */}
      <div className="relative px-4.5 pb-2 pt-3">
        <span className="absolute left-4 top-[13px] h-[9px] w-6 -rotate-34 rounded-full bg-van-headlight" aria-hidden />
        <span className="absolute right-4 top-[13px] h-[9px] w-6 rotate-34 rounded-full bg-van-headlight" aria-hidden />
        <div className="flex min-h-3.5 justify-between gap-3 px-8 text-[11px] font-semibold uppercase leading-3.5 tracking-widest text-white">
          <span>{frontLabel}</span>
          {countLabel && <span>{countLabel}</span>}
        </div>
        <div
          className="relative mt-2 h-6.5 overflow-hidden rounded-b-lg rounded-t-[50%_18px] bg-van-glass"
          aria-hidden
        >
          <span className="absolute bottom-1 left-[20%] h-0.5 w-[26%] max-w-21 origin-bottom-left -rotate-9 rounded-full bg-slate-400" />
          <span className="absolute bottom-1 left-[54%] h-0.5 w-[26%] max-w-21 origin-bottom-left -rotate-9 rounded-full bg-slate-400" />
        </div>
      </div>

      {/* Cabin floor, edged by the cut white roof */}
      <div
        className={`relative mx-2.5 flex flex-col rounded-b-[14px] rounded-t-[18px] border-[3px] border-van-roof-edge bg-van-floor pt-3 ${CABIN[variant]}`}
      >
        <div className="absolute inset-y-3.5 -left-[11px] flex w-[5px] flex-col gap-2" aria-hidden>
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="flex-1 rounded-sm bg-van-glass" />
          ))}
        </div>

        <div className="@container relative">
          {/* Top row: Driver, 1, 2 in three equal 1fr tracks, with a 16px
              spacer after the driver and 8px between seats 1 and 2. */}
          <div
            className={`grid grid-cols-[minmax(0,1fr)_1rem_minmax(0,1fr)_0.5rem_minmax(0,1fr)] ${TOP_ROW[variant]}`}
          >
            <div className="flex min-w-0 flex-col text-slate-600">
              <span className="mx-0.5 grid flex-1 place-items-center rounded-t-xl border-[1.5px] border-b-0 border-dashed border-slate-400">
                <SeatIcon name="steering" className="size-7" strokeWidth={1.8} />
              </span>
              <span
                className={`rounded-b-[14px] rounded-t-md bg-seat-open-back px-1 text-center text-[11px] font-semibold text-slate-800 [overflow-wrap:anywhere] ${DRIVER_BACK[variant]}`}
              >
                {driverLabel}
              </span>
            </div>
            <span aria-hidden />
            {renderSeat(seatOne)}
            <span aria-hidden />
            {renderSeat(seatTwo)}
          </div>
          <span className={`absolute inset-y-0.5 w-[5px] rounded-sm bg-van-glass ${WALL_RIGHT[variant]}`} aria-hidden />
        </div>

        {/* Rows 2–5 (3–5, 6–8, 9–11, 12–15) in a 4-column grid. */}
        <div className={`grid grid-cols-4 ${BODY[variant]}`}>
          {/* The empty fourth column is the aisle beside the sliding door. */}
          <span
            className="relative col-start-4 row-start-1 rounded-[10px] bg-[repeating-linear-gradient(to_bottom,var(--color-van-floor-rib)_0_3px,var(--color-van-floor)_3px_9px)]"
            style={{ gridRowEnd: `span ${AISLE_ROWS}` }}
            aria-hidden
          >
            <span
              className={`absolute inset-y-0 w-[13px] rounded-md border-2 border-van-roof-edge bg-van-body-shade ${DOOR_RIGHT[variant]}`}
            >
              <span className="absolute bottom-[42%] left-0.5 top-2 w-1 rounded-sm bg-van-glass" />
              <span className="absolute bottom-[12%] left-0.5 h-5.5 w-1 rounded-sm bg-white" />
            </span>
          </span>
          {/* Optional bonus seats, drawn over the aisle strip when present. */}
          {renderBonus &&
            BONUS_SEAT_SLOTS.map((slot) => {
              const node = renderBonus(slot.id, slot.facing);
              return node ? (
                <div
                  key={slot.id}
                  className={`relative z-10 grid min-w-0 ${variant === "passenger" ? "aspect-square" : ""}`}
                  style={{ gridRow: slot.row + 1, gridColumn: 4 }}
                >
                  {node}
                </div>
              ) : null;
            })}
          {SEAT_BODY_ROWS.flatMap((row, r) =>
            row.map((id, c) =>
              id === null ? null : (
                <div
                  key={id}
                  className={`relative grid min-w-0 ${variant === "passenger" ? "aspect-square" : ""}`}
                  style={{ gridRow: r + 1, gridColumn: c + 1 }}
                >
                  {renderSeat(id)}
                  {c === 3 && (
                    <span
                      className={`absolute inset-y-0.5 w-[5px] rounded-sm bg-van-glass ${WALL_RIGHT[variant]}`}
                      aria-hidden
                    />
                  )}
                </div>
              ),
            ),
          )}
        </div>
      </div>

      {/* Tail: lights, rear glass, taxi code plate */}
      <div className="flex items-center gap-2.5 px-4.5 pb-2.5 pt-[7px]" aria-hidden>
        <span className="h-[9px] w-4.5 rounded bg-van-taillight ring-[1.5px] ring-white" />
        <span className="h-[9px] flex-1 rounded-b-lg rounded-t-[3px] bg-van-glass" />
        {plate && (
          <span className="rounded bg-white px-2 py-px font-mono text-xs font-bold tracking-wider text-slate-950">
            {plate}
          </span>
        )}
        <span className="h-[9px] w-4.5 rounded bg-van-taillight ring-[1.5px] ring-white" />
      </div>
    </div>
  );
}
