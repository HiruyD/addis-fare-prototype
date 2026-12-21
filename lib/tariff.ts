/**
 * Provisional distance tariff. Replace the provider when a verified API exists.
 *
 * Distances are INTERNAL. Passengers and the Redat only ever pick and see stop
 * names; `quoteTrip()` returns a quote without any distance so km can never
 * reach the UI by accident. Use `tripDistanceKm()` only for verification.
 */

// ---------------------------------------------------------------------------
// Brackets (unchanged from the provisional table)
// ---------------------------------------------------------------------------

export type TariffSource = "provisional_static" | "api";

export type TariffQuote =
  | { status: "quoted"; amountETB: number; distanceKm: number; source: TariffSource; effectiveLabel: string }
  | { status: "needs_api_rate" | "invalid_distance" | "out_of_range"; distanceKm: number; source: TariffSource; effectiveLabel: string };

export interface TariffProvider {
  source: TariffSource;
  effectiveLabel: string;
  lookupFare(distanceKm: number): TariffQuote;
}

export const provisionalTariffProvider: TariffProvider = {
  source: "provisional_static",
  effectiveLabel: "Illustrative provisional table · pending official tariff API",
  lookupFare(distanceKm) {
    const metadata = { distanceKm, source: this.source, effectiveLabel: this.effectiveLabel };
    if (!Number.isFinite(distanceKm) || distanceKm < 0) return { ...metadata, status: "invalid_distance" };
    if (distanceKm > 20) return { ...metadata, status: "out_of_range" };
    if (distanceKm <= 2.5) return { ...metadata, status: "quoted", amountETB: 10 };
    if (distanceKm <= 5) return { ...metadata, status: "quoted", amountETB: 20 };
    if (distanceKm <= 10) return { ...metadata, status: "quoted", amountETB: 35 };
    // The 10.1–15.0 km rate was not quoted. Decimal values between 15.0
    // and 15.1 are also unresolved; never invent an official rate for them.
    if (distanceKm < 15.1) return { ...metadata, status: "needs_api_rate" };
    if (distanceKm <= 17.5) return { ...metadata, status: "quoted", amountETB: 50 };
    return { ...metadata, status: "quoted", amountETB: 55 };
  },
};

/** Swap this one binding for an API-backed provider later. */
export const tariffProvider: TariffProvider = provisionalTariffProvider;

export function calculateMinibusFareETB(distanceKm: number): TariffQuote {
  return tariffProvider.lookupFare(distanceKm);
}

// ---------------------------------------------------------------------------
// Internal stop positions (km from each route's first stop)
// ---------------------------------------------------------------------------

/**
 * Illustrative road-distance estimates for the prototype, NOT surveyed values.
 * Every stop in data/mock-routes.json must appear here, in route order, with
 * strictly increasing km (checked by `verifyRouteDistances`).
 */
const ROUTE_STOP_KM: Record<string, Record<string, number>> = {
  "bole-medhanialem-megenagna": {
    "Bole Medhanialem": 0,
    "Edna Mall": 1.0,
    Atlas: 2.2,
    Urael: 3.6,
    Hayahulet: 5.4,
    Megenagna: 7.6,
  },
  "bole-medhanialem-mexico": {
    "Bole Medhanialem": 0,
    "Edna Mall": 1.0,
    Atlas: 2.2,
    Urael: 3.6,
    Stadium: 5.9,
    Mexico: 7.4,
  },
  "piassa-mexico-saris": {
    Piassa: 0,
    Mexico: 3.0,
    // Piassa → Saris falls in the unquoted 10.1–15.0 km gap on purpose, so
    // the "rate needed" checkout block is exercised in the prototype.
    Saris: 12.4,
  },
};

/**
 * Internal only: km for a forward trip on a route, rounded to 0.1 km.
 * `null` if the route/stops are unknown or the trip is not forward.
 */
export function tripDistanceKm(routeId: string, originStop: string, destinationStop: string): number | null {
  const km = ROUTE_STOP_KM[routeId];
  const a = km?.[originStop];
  const b = km?.[destinationStop];
  if (a === undefined || b === undefined || b <= a) return null;
  return Math.round((b - a) * 10) / 10;
}

/** Checks that each route's stops have km data in strictly increasing order. */
export function verifyRouteDistances(routes: readonly { routeId: string; stops: readonly string[] }[]): string[] {
  const problems: string[] = [];
  for (const r of routes) {
    const km = ROUTE_STOP_KM[r.routeId];
    if (!km) {
      problems.push(`${r.routeId}: no distance table`);
      continue;
    }
    let prev = -Infinity;
    for (const stop of r.stops) {
      const v = km[stop];
      if (v === undefined) problems.push(`${r.routeId}: no km for "${stop}"`);
      else if (v <= prev) problems.push(`${r.routeId}: km not increasing at "${stop}"`);
      else prev = v;
    }
  }
  return problems;
}

// ---------------------------------------------------------------------------
// UI-facing quote (no distance)
// ---------------------------------------------------------------------------

export type TripQuote =
  | { status: "quoted"; amountETB: number; source: TariffSource }
  | { status: "needs_api_rate" | "out_of_range" | "unknown_trip"; source: TariffSource };

/**
 * Fare for a forward trip between two stops, verified against the provisional
 * brackets. `needs_api_rate` blocks checkout until an API rate exists.
 */
export function quoteTrip(routeId: string, originStop: string, destinationStop: string): TripQuote {
  const source = tariffProvider.source;
  const km = tripDistanceKm(routeId, originStop, destinationStop);
  if (km === null) return { status: "unknown_trip", source };
  const q = tariffProvider.lookupFare(km);
  if (q.status === "quoted") return { status: "quoted", amountETB: q.amountETB, source };
  if (q.status === "invalid_distance") return { status: "unknown_trip", source };
  return { status: q.status, source };
}
