/**
 * Mid-trip fare adjustments: pure helpers shared by Passenger and Redat UIs.
 *
 * The original FareIntent never changes. Its `adjustments` array records each
 * extension / early drop-off; everything here is derived from that history.
 */
import type { FareAdjustment, FareIntent } from "@/lib/contracts";
import { stopsAfter, stopsBetween } from "@/lib/routes";
import { quoteTrip, type TripQuote } from "@/lib/tariff";

/** Where the passenger is currently going (latest adjustment wins). */
export function currentDestination(fare: FareIntent): string {
  const last = fare.adjustments[fare.adjustments.length - 1];
  return last ? last.toStopId : fare.destinationStop;
}

/** Original fare plus settled extension payments (what the passenger has paid). */
export function paidSoFarETB(fare: FareIntent): number {
  return fare.adjustments.reduce(
    (sum, a) => (a.type === "extension" && a.status === "settled" ? sum + a.amountDeltaETB : sum),
    fare.amountETB,
  );
}

export function pendingAdjustment(fare: FareIntent): FareAdjustment | undefined {
  return fare.adjustments.find((a) => a.status === "pending_redat");
}

/** After an early drop-off the trip is over; no further changes. */
export function tripClosed(fare: FareIntent): boolean {
  return fare.adjustments.some((a) => a.type === "early_dropoff_refund");
}

/** Whether the passenger may request a change on this fare right now. */
export function canAdjust(fare: FareIntent): boolean {
  return fare.status === "paid" && !pendingAdjustment(fare) && !tripClosed(fare);
}

export interface StopOption {
  stop: string;
  quote: TripQuote;
  /**
   * Extension: extra to pay (>= 0). Early drop-off: refund (>= 0).
   * `null` when the new trip has no rate yet (checkout blocked).
   */
  amountETB: number | null;
}

/** Farther stops on the route, priced from the original origin. */
export function extensionOptions(fare: FareIntent): StopOption[] {
  const paid = paidSoFarETB(fare);
  return stopsAfter(fare.routeId, currentDestination(fare)).map((stop) => {
    const quote = quoteTrip(fare.routeId, fare.originStop, stop);
    return {
      stop,
      quote,
      amountETB: quote.status === "quoted" ? Math.max(0, quote.amountETB - paid) : null,
    };
  });
}

/** Earlier stops (after the origin, before the current destination). */
export function earlyDropOptions(fare: FareIntent): StopOption[] {
  const paid = paidSoFarETB(fare);
  return stopsBetween(fare.routeId, fare.originStop, currentDestination(fare)).map((stop) => {
    const quote = quoteTrip(fare.routeId, fare.originStop, stop);
    return {
      stop,
      quote,
      amountETB: quote.status === "quoted" ? Math.max(0, paid - quote.amountETB) : null,
    };
  });
}
