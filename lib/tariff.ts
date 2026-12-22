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
 * Corridors are kept within the quoted brackets (≤ 10 km) except for one
 * deliberate gap demo, so short hops, extensions and early drop-offs price
 * cleanly at 10 / 20 / 35 ETB.
 * Every stop in data/mock-routes.json must appear here, in route order, with
 * strictly increasing km (checked by `verifyRouteDistances`).
 */
const ROUTE_STOP_KM: Record<string, Record<string, number>> = {
  // East–West core
  "tor-hailoch-megenagna": {
    "Tor Hailoch": 0,
    Mexico: 2.4,
    "Meskel Square": 4.1,
    Kazanchis: 5.6,
    Megenagna: 9.4,
  },
  // Bole / airport strip
  "bole-michael-mexico": {
    "Bole Michael": 0,
    "Bole (Medhanealem)": 1.2,
    "Edna Mall": 1.9,
    Atlas: 3.0,
    Urael: 4.3,
    "Meskel Square": 6.4,
    Stadium: 7.2,
    Mexico: 8.6,
  },
  // North–south market / industrial
  "merkato-kality": {
    Merkato: 0,
    Mexico: 2.6,
    Gotera: 5.4,
    Kera: 6.6,
    Saris: 9.0,
    // Merkato → Kality (12.6) is the ONE trip in the unquoted 10.1–15.0 km
    // gap, on purpose, so the "rate needed" checkout block can be demoed.
    // Every other trip on every corridor gets a provisional quote.
    Kality: 12.6,
  },
  // Historic & eastern hub
  "piassa-ayat": {
    Piassa: 0,
    "Arat Kilo": 1.8,
    Ambassador: 3.1,
    Megenagna: 6.0,
    CMC: 8.1,
    Ayat: 9.8,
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
