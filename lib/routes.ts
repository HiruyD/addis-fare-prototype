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
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14,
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
