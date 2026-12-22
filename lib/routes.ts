/**
 * Typed access to the shared route fixture (data/mock-routes.json).
 * A route is an ordered list of stop names. Any forward trip (a later stop on
 * the same route) is a trip; its fare comes from `quoteTrip()` in
 * lib/tariff.ts. There are no reverse trips.
 */
import routesJson from "@/data/mock-routes.json";
import type { BaseSeatId, BonusSeatId, SeatId } from "@/lib/contracts";

export interface MockRoute {
  routeId: string;
  stops: string[];
}

export const ROUTES: readonly MockRoute[] = routesJson as MockRoute[];

export const BASE_SEAT_IDS: readonly BaseSeatId[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
];
export const BONUS_SEAT_IDS: readonly BonusSeatId[] = ["B1", "B2"];
/** Every seat the store tracks, in display order (1–15, then B1, B2). */
export const SEAT_IDS: readonly SeatId[] = [...BASE_SEAT_IDS, ...BONUS_SEAT_IDS];

export function isBonusSeat(id: SeatId): id is BonusSeatId {
  return id === "B1" || id === "B2";
}

/** Sort comparator for seat IDs: 1–15 numerically, then B1, B2. */
export function compareSeats(a: SeatId, b: SeatId): number {
  return SEAT_IDS.indexOf(a) - SEAT_IDS.indexOf(b);
}

/** Parses a seat ID back from a string (e.g. a <select> value). */
export function parseSeatId(raw: string): SeatId | null {
  return SEAT_IDS.find((id) => String(id) === raw) ?? null;
}

/**
 * Physical 15-seat minibus layout (SPEC.md), shared by the Passenger seat
 * picker and the Redat manifest so both always show the same arrangement.
 *
 * Top row: three equal-width boxes. The gap between the driver and seat 1 is
 * wider than the gap between seats 1 and 2 (see the components for spacing).
 */
export const SEAT_TOP_ROW: readonly ["driver", SeatId, SeatId] = ["driver", 1, 2];

/**
 * Rows 2–5 as a 4-column grid read row by row; `null` is the aisle / door gap:
 *   3 · 4 · 5 · _
 *   6 · 7 · 8 · _
 *   9 · 10 · 11 · _
 *   12 · 13 · 14 · 15   (back row of four)
 */
export const SEAT_BODY_ROWS: readonly (readonly (SeatId | null)[])[] = [
  [3, 4, 5, null],
  [6, 7, 8, null],
  [9, 10, 11, null],
  [12, 13, 14, 15],
];

/**
 * Bonus seats sit in the aisle strip (column 4 of the body grid), drawn over
 * the aisle only when the Redat has revealed them. `row` is the body row index.
 *   B1: behind seat 2, beside seat 5, facing BACKWARD (rotated 180°).
 *   B2: in front of seat 15, beside seat 11, facing forward.
 */
export const BONUS_SEAT_SLOTS: readonly { id: BonusSeatId; row: number; facing: "forward" | "backward" }[] = [
  { id: "B1", row: 0, facing: "backward" },
  { id: "B2", row: 2, facing: "forward" },
];

export function getRoute(routeId: string): MockRoute | undefined {
  return ROUTES.find((r) => r.routeId === routeId);
}

/** Stops a trip can start from: every stop except the last. */
export function originsFor(routeId: string): string[] {
  return getRoute(routeId)?.stops.slice(0, -1) ?? [];
}

/** Stops after `originStop` on the route (forward trips only). */
export function destinationsFor(routeId: string, originStop: string): string[] {
  const stops = getRoute(routeId)?.stops ?? [];
  const i = stops.indexOf(originStop);
  return i < 0 ? [] : stops.slice(i + 1);
}

/** Stops strictly between two stops on the route, in order. */
export function stopsBetween(routeId: string, fromStop: string, toStop: string): string[] {
  const stops = getRoute(routeId)?.stops ?? [];
  const a = stops.indexOf(fromStop);
  const b = stops.indexOf(toStop);
  return a < 0 || b < 0 || b <= a ? [] : stops.slice(a + 1, b);
}

/** Stops after `stop` on the route. */
export function stopsAfter(routeId: string, stop: string): string[] {
  return destinationsFor(routeId, stop);
}
