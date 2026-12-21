/** Shared JSON wire types. Keep these fields aligned with SPEC.md. */
export type SeatId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;

export type PaymentMethod = "telebirr" | "cbe_birr" | "bank_qr" | "cash";
export type FareStatus = "pending" | "paid" | "failed";
export type PayoutMethod = "telebirr" | "wallet";
export type ChangeStatus = "sent" | "pending";
export type SeatStatus = "empty" | "paid_digital" | "paid_cash" | "pending";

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
