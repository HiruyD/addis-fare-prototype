/** Shared JSON wire types. Keep these fields aligned with SPEC.md. */
export type SeatId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;

export type PaymentMethod = "telebirr" | "cbe_birr" | "bank_qr" | "cash";
export type FareStatus = "pending" | "paid" | "failed";
export type PayoutMethod = "telebirr" | "wallet";
export type ChangeStatus = "sent" | "pending";
export type SeatStatus = "empty" | "paid_digital" | "paid_cash" | "pending";
export type AdjustmentType = "extension" | "early_dropoff_refund";
export type AdjustmentStatus = "pending_redat" | "settled";

/**
 * A mid-trip change to a paid fare. Appended to `FareIntent.adjustments`;
 * the fare's own fields never change after creation.
 *
 * - `extension`: `fromStopId` = destination before the change, `toStopId` =
 *   the farther stop; `amountDeltaETB` >= 0 is what the passenger pays extra.
 * - `early_dropoff_refund`: `toStopId` = the earlier stop where the passenger
 *   actually got off; `amountDeltaETB` <= 0 is the refund (0 = same band).
 *
 * Stop IDs are the stop names from `data/mock-routes.json`.
 */
export interface FareAdjustment {
  id: string;
  type: AdjustmentType;
  fromStopId: string;
  toStopId: string;
  amountDeltaETB: number;
  method: PaymentMethod;
  status: AdjustmentStatus;
  createdAt: string;
}

export interface FareIntent {
  id: string;
  taxiCode: string;
  routeId: string;
  originStop: string;
  destinationStop: string;
  amountETB: number;
  seatId: SeatId;
  paymentMethod: PaymentMethod;
  status: FareStatus;
  createdAt: string;
  /** Mid-trip changes, oldest first. Always present; `[]` when none. */
  adjustments: FareAdjustment[];
}

export interface CashChangeRecord {
  id: string;
  fareIntentId: string;
  cashReceivedETB: number;
  fareAmountETB: number;
  changeDueETB: number;
  recipientPhone: string;
  payoutMethod: PayoutMethod;
  status: ChangeStatus;
}

export interface SeatState {
  seatId: SeatId;
  status: SeatStatus;
  destinationStop: string | null;
}
