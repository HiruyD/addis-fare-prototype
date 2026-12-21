/**
 * Typed access to the shared route fixture (data/mock-routes.json).
 * UI-only helpers: these do not change the wire contract in lib/contracts.ts.
 */
import routesJson from "@/data/mock-routes.json";
import type { SeatId } from "@/lib/contracts";

export interface MockFare {
  originStop: string;
  destinationStop: string;
  amountETB: number;
}

export interface MockRoute {
  routeId: string;
  stops: string[];
  fares: MockFare[];
}

export const ROUTES: readonly MockRoute[] = routesJson as MockRoute[];

export const SEAT_IDS: readonly SeatId[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
];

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

export function getRoute(routeId: string): MockRoute | undefined {
  return ROUTES.find((r) => r.routeId === routeId);
}

/** Only listed origin/destination pairs are supported (no reverse fares). */
export function findFare(
  routeId: string,
  originStop: string,
  destinationStop: string,
): MockFare | undefined {
  return getRoute(routeId)?.fares.find(
    (f) => f.originStop === originStop && f.destinationStop === destinationStop,
  );
}

export function originsFor(routeId: string): string[] {
  const route = getRoute(routeId);
  if (!route) return [];
  return route.stops.filter((s) => route.fares.some((f) => f.originStop === s));
}

export function destinationsFor(routeId: string, originStop: string): string[] {
  const route = getRoute(routeId);
  if (!route) return [];
  return route.stops.filter((s) =>
    route.fares.some((f) => f.originStop === originStop && f.destinationStop === s),
  );
}

/** Every stop that is a valid destination on a route. */
export function destinationStopsFor(routeId: string): string[] {
  const route = getRoute(routeId);
  if (!route) return [];
  return route.stops.filter((s) => route.fares.some((f) => f.destinationStop === s));
}

export function routeLabel(route: MockRoute): string {
  return route.stops.join(" → ");
}
