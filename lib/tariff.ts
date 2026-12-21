/** Illustrative distance table. Replace this provider when a verified API is available. */
export type TariffQuote =
  | { status: "quoted"; amountETB: number; distanceKm: number; source: "provisional_static" | "api"; effectiveLabel: string }
  | { status: "needs_api_rate" | "invalid_distance" | "out_of_range"; distanceKm: number; source: "provisional_static" | "api"; effectiveLabel: string };

export interface TariffProvider {
  source: "provisional_static" | "api";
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
