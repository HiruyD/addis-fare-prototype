/**
 * Pure ledger rules shared by the browser store (`lib/shift-store.ts`) and the
 * shared demo-room API (`app/api/demo-sessions`). No React, no storage, no
 * clock reads: the caller passes `nowMs`, so the same action gives the same
 * result on a phone (optimistic update) and on the server (authoritative).
 *
 * Every record uses the wire types from lib/contracts.ts unchanged.
 */
import { currentDestination } from "@/lib/adjustments";
import type {
  AdjustmentType,
  BonusSeatId,
  CashChangeRecord,
  FareAdjustment,
  FareIntent,
  PaymentMethod,
  PayoutMethod,
  SeatId,
  SeatState,
} from "@/lib/contracts";
import { getRoute, isBonusSeat, ROUTES, SEAT_IDS } from "@/lib/routes";

/** UI-only metadata about the most recent fare that landed (not a wire type). */
export interface FareLanded {
  fareIntentId: string;
  seatId: SeatId;
  amountETB: number;
  paymentMethod: PaymentMethod;
  destinationStop: string;
  /** Epoch ms on the device that renders it. */
  at: number;
}

/** The part of a shift every phone in a shared demo taxi sees. */
export interface SharedShift {
  taxiCode: string;
  routeId: string;
  seats: SeatState[];
  fares: FareIntent[];
  changes: CashChangeRecord[];
  lastLanded: FareLanded | null;
  /** Bonus seats the Redat has revealed. Hidden bonus seats can't be booked. */
  bonusVisible: BonusSeatId[];
  seq: number;
}

/** Per-device simulation state; never shared with other phones. */
export interface DeviceState {
  /** Simulated passenger offline wallet (ETB, whole birr). */
  offlineBalanceETB: number;
  passengerOnline: boolean;
  /** Fare IDs paid from the offline balance while offline; settle on reconnect. */
  offlineQueue: string[];
}

export type ShiftState = SharedShift & DeviceState;

export function emptySeats(): SeatState[] {
  return SEAT_IDS.map((seatId) => ({ seatId, status: "empty", destinationStop: null }));
}

export function freshShared(taxiCode: string): SharedShift {
  return {
    taxiCode,
    routeId: ROUTES[0].routeId,
    seats: emptySeats(),
    fares: [],
    changes: [],
    lastLanded: null,
    bonusVisible: [],
    seq: 1,
  };
}

export const INITIAL_DEVICE: DeviceState = {
  offlineBalanceETB: 150,
  passengerOnline: true,
  offlineQueue: [],
};

export function sharedOf(s: SharedShift): SharedShift {
  const { taxiCode, routeId, seats, fares, changes, lastLanded, bonusVisible, seq } = s;
  return { taxiCode, routeId, seats, fares, changes, lastLanded, bonusVisible, seq };
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

/**
 * Every change to the shared ledger. IDs for new records are minted by the
 * device that creates them, so an optimistic record keeps its ID once the
 * server confirms it.
 */
export type ShiftAction =
  | { type: "board"; taxiCode: string; routeId: string }
  | {
      type: "createFare";
      id: string;
      seatId: SeatId;
      originStop: string;
      destinationStop: string;
      amountETB: number;
      paymentMethod: PaymentMethod;
    }
  | { type: "settleFare"; fareIntentId: string; outcome: "paid" | "failed" }
  | {
      type: "createChange";
      id: string;
      fareIntentId: string;
      cashReceivedETB: number;
      recipientPhone: string;
      payoutMethod: PayoutMethod;
    }
  | { type: "markChangeSent"; changeId: string }
  | {
      type: "addAdjustment";
      id: string;
      fareIntentId: string;
      adjustmentType: AdjustmentType;
      toStopId: string;
      amountDeltaETB: number;
      method: PaymentMethod;
      status: FareAdjustment["status"];
    }
  | {
      type: "settleAdjustment";
      fareIntentId: string;
      adjustmentId: string;
      refundMethod?: PaymentMethod;
    }
  | { type: "weraj"; seatId: SeatId }
  | { type: "restoreSeat"; seat: SeatState }
  | { type: "revealBonus"; seatId: BonusSeatId }
  | { type: "hideBonus"; seatId: BonusSeatId };

function updateSeat(seats: SeatState[], next: SeatState): SeatState[] {
  return seats.map((seat) => (seat.seatId === next.seatId ? next : seat));
}

function landedFrom(fare: FareIntent, a: FareAdjustment, at: number): FareLanded {
  return {
    fareIntentId: a.id,
    seatId: fare.seatId,
    amountETB: a.amountDeltaETB,
    paymentMethod: a.method,
    destinationStop: a.toStopId,
    at,
  };
}

/**
 * A bonus seat is "in use" while anyone is on or booking it (seat not empty,
 * including offline-queued fares) or a trip change on it awaits the Redat.
 * Such a seat must stay visible.
 */
export function bonusSeatInUse(s: SharedShift, id: BonusSeatId): boolean {
  const seat = s.seats.find((x) => x.seatId === id);
  if (seat && seat.status !== "empty") return true;
  return s.fares.some(
    (f) =>
      f.seatId === id &&
      (f.status === "pending" || f.adjustments.some((a) => a.status === "pending_redat")),
  );
}

/**
 * Applies one action. Returns the SAME object when the action is refused or
 * changes nothing (seat taken, fare already settled, duplicate ID…), so
 * callers can tell "applied" from "refused" with `next !== prev`.
 * Re-applying an action that already landed is always a no-op.
 */
export function applyAction<S extends SharedShift>(s: S, a: ShiftAction, nowMs: number): S {
  const iso = new Date(nowMs).toISOString();
  switch (a.type) {
    case "board": {
      if (s.taxiCode === a.taxiCode && s.routeId === a.routeId) return s;
      if (!getRoute(a.routeId)) return s;
      // A taxi with riders aboard can't switch corridors.
      if (a.routeId !== s.routeId && s.seats.some((x) => x.status !== "empty")) return s;
      return { ...s, taxiCode: a.taxiCode, routeId: a.routeId };
    }

    case "createFare": {
      if (s.fares.some((f) => f.id === a.id)) return s;
      const seat = s.seats.find((x) => x.seatId === a.seatId);
      if (!seat || seat.status !== "empty") return s;
      if (isBonusSeat(a.seatId) && !s.bonusVisible.includes(a.seatId)) return s;
      const intent: FareIntent = {
        id: a.id,
        taxiCode: s.taxiCode,
        routeId: s.routeId,
        originStop: a.originStop,
        destinationStop: a.destinationStop,
        amountETB: a.amountETB,
        seatId: a.seatId,
        paymentMethod: a.paymentMethod,
        status: "pending",
        createdAt: iso,
        adjustments: [],
      };
      return {
        ...s,
        seq: s.seq + 1,
        fares: [...s.fares, intent],
        seats: updateSeat(s.seats, {
          seatId: a.seatId,
          status: "pending",
          destinationStop: a.destinationStop,
        }),
      };
    }

    case "settleFare": {
      const fare = s.fares.find((f) => f.id === a.fareIntentId);
      if (!fare || fare.status !== "pending") return s;
      const settled: FareIntent = { ...fare, status: a.outcome };
      const fares = s.fares.map((f) => (f.id === fare.id ? settled : f));
      if (a.outcome === "failed") {
        return {
          ...s,
          fares,
          changes: s.changes.filter((c) => c.fareIntentId !== fare.id),
          seats: updateSeat(s.seats, { seatId: fare.seatId, status: "empty", destinationStop: null }),
        };
      }
      return {
        ...s,
        fares,
        seats: updateSeat(s.seats, {
          seatId: fare.seatId,
          status: fare.paymentMethod === "cash" ? "paid_cash" : "paid_digital",
          destinationStop: fare.destinationStop,
        }),
        lastLanded: {
          fareIntentId: fare.id,
          seatId: fare.seatId,
          amountETB: fare.amountETB,
          paymentMethod: fare.paymentMethod,
          destinationStop: fare.destinationStop,
          at: nowMs,
        },
      };
    }

    case "createChange": {
      if (s.changes.some((c) => c.id === a.id)) return s;
      const fare = s.fares.find((f) => f.id === a.fareIntentId);
      if (!fare || fare.paymentMethod !== "cash" || fare.status === "failed") return s;
      if (a.cashReceivedETB < fare.amountETB) return s;
      const record: CashChangeRecord = {
        id: a.id,
        fareIntentId: fare.id,
        cashReceivedETB: a.cashReceivedETB,
        fareAmountETB: fare.amountETB,
        changeDueETB: a.cashReceivedETB - fare.amountETB,
        recipientPhone: a.recipientPhone,
        payoutMethod: a.payoutMethod,
        status: "pending",
      };
      return {
        ...s,
        seq: s.seq + 1,
        changes: [...s.changes.filter((c) => c.fareIntentId !== fare.id), record],
      };
    }

    case "markChangeSent": {
      const rec = s.changes.find((c) => c.id === a.changeId);
      const fare = rec && s.fares.find((f) => f.id === rec.fareIntentId);
      // Change can only be sent once the Redat has accepted the cash.
      if (!rec || rec.status !== "pending" || fare?.status !== "paid") return s;
      return {
        ...s,
        changes: s.changes.map((c) => (c.id === a.changeId ? { ...c, status: "sent" } : c)),
      };
    }

    case "addAdjustment": {
      const fare = s.fares.find((f) => f.id === a.fareIntentId);
      if (!fare || fare.status !== "paid") return s;
      if (fare.adjustments.some((x) => x.id === a.id || x.status === "pending_redat")) return s;
      const adj: FareAdjustment = {
        id: a.id,
        type: a.adjustmentType,
        fromStopId: currentDestination(fare),
        toStopId: a.toStopId,
        amountDeltaETB: a.amountDeltaETB,
        method: a.method,
        status: a.status,
        createdAt: iso,
      };
      const updated: FareIntent = { ...fare, adjustments: [...fare.adjustments, adj] };
      const seat = s.seats.find((x) => x.seatId === fare.seatId);
      const seats =
        seat && seat.status !== "empty"
          ? updateSeat(s.seats, { ...seat, destinationStop: a.toStopId })
          : s.seats;
      const landed = adj.type === "extension" && adj.status === "settled" && adj.amountDeltaETB > 0;
      return {
        ...s,
        seq: s.seq + 1,
        fares: s.fares.map((f) => (f.id === fare.id ? updated : f)),
        seats,
        lastLanded: landed ? landedFrom(fare, adj, nowMs) : s.lastLanded,
      };
    }

    case "settleAdjustment": {
      const fare = s.fares.find((f) => f.id === a.fareIntentId);
      const adj = fare?.adjustments.find((x) => x.id === a.adjustmentId);
      if (!fare || !adj || adj.status !== "pending_redat") return s;
      const done: FareAdjustment = {
        ...adj,
        status: "settled",
        method: adj.type === "early_dropoff_refund" ? (a.refundMethod ?? adj.method) : adj.method,
      };
      const updated: FareIntent = {
        ...fare,
        adjustments: fare.adjustments.map((x) => (x.id === adj.id ? done : x)),
      };
      // A refunded passenger has got off, so their seat is freed.
      const seats =
        done.type === "early_dropoff_refund"
          ? updateSeat(s.seats, { seatId: fare.seatId, status: "empty", destinationStop: null })
          : s.seats;
      return {
        ...s,
        fares: s.fares.map((f) => (f.id === fare.id ? updated : f)),
        seats,
        lastLanded: done.type === "extension" ? landedFrom(fare, done, nowMs) : s.lastLanded,
      };
    }

    case "weraj": {
      const seat = s.seats.find((x) => x.seatId === a.seatId);
      if (!seat || seat.status === "empty") return s;
      return {
        ...s,
        seats: updateSeat(s.seats, { seatId: a.seatId, status: "empty", destinationStop: null }),
      };
    }

    case "restoreSeat": {
      const current = s.seats.find((x) => x.seatId === a.seat.seatId);
      if (current?.status !== "empty" || a.seat.status === "empty") return s;
      // A bonus seat hidden in the meantime is revealed again with its rider.
      const id = a.seat.seatId;
      const bonusVisible =
        isBonusSeat(id) && !s.bonusVisible.includes(id) ? [...s.bonusVisible, id] : s.bonusVisible;
      return { ...s, seats: updateSeat(s.seats, a.seat), bonusVisible };
    }

    case "revealBonus":
      if (s.bonusVisible.includes(a.seatId)) return s;
      return { ...s, bonusVisible: [...s.bonusVisible, a.seatId] };

    case "hideBonus":
      if (!s.bonusVisible.includes(a.seatId) || bonusSeatInUse(s, a.seatId)) return s;
      return { ...s, bonusVisible: s.bonusVisible.filter((x) => x !== a.seatId) };
  }
}

// ---------------------------------------------------------------------------
// Validation for actions that arrive over the network
// ---------------------------------------------------------------------------

const PAYMENT_METHODS: readonly PaymentMethod[] = ["telebirr", "cbe_birr", "bank_qr", "cash"];
const PAYOUT_METHODS: readonly PayoutMethod[] = ["telebirr", "wallet"];
const SEAT_STATUSES: readonly SeatState["status"][] = ["empty", "paid_digital", "paid_cash", "pending"];

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 80): v is string => typeof v === "string" && v.length > 0 && v.length <= max;
const birr = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
const oneOf = <T>(v: unknown, xs: readonly T[]): v is T => xs.includes(v as T);
const seatId = (v: unknown): v is SeatId => oneOf(v, SEAT_IDS);
const bonusId = (v: unknown): v is BonusSeatId => v === "B1" || v === "B2";

/** Returns a well-formed action, or `null`. Ledger rules are applyAction's job. */
export function parseAction(v: unknown): ShiftAction | null {
  if (!isObj(v)) return null;
  switch (v.type) {
    case "board":
      return str(v.taxiCode, 16) && str(v.routeId)
        ? { type: "board", taxiCode: v.taxiCode, routeId: v.routeId }
        : null;
    case "createFare":
      return str(v.id) && seatId(v.seatId) && str(v.originStop) && str(v.destinationStop) &&
        birr(v.amountETB, 1, 10_000) && oneOf(v.paymentMethod, PAYMENT_METHODS)
        ? {
            type: "createFare",
            id: v.id,
            seatId: v.seatId,
            originStop: v.originStop,
            destinationStop: v.destinationStop,
            amountETB: v.amountETB,
            paymentMethod: v.paymentMethod,
          }
        : null;
    case "settleFare":
      return str(v.fareIntentId) && (v.outcome === "paid" || v.outcome === "failed")
        ? { type: "settleFare", fareIntentId: v.fareIntentId, outcome: v.outcome }
        : null;
    case "createChange":
      return str(v.id) && str(v.fareIntentId) && birr(v.cashReceivedETB, 1, 100_000) &&
        str(v.recipientPhone, 20) && oneOf(v.payoutMethod, PAYOUT_METHODS)
        ? {
            type: "createChange",
            id: v.id,
            fareIntentId: v.fareIntentId,
            cashReceivedETB: v.cashReceivedETB,
            recipientPhone: v.recipientPhone,
            payoutMethod: v.payoutMethod,
          }
        : null;
    case "markChangeSent":
      return str(v.changeId) ? { type: "markChangeSent", changeId: v.changeId } : null;
    case "addAdjustment":
      return str(v.id) && str(v.fareIntentId) && str(v.toStopId) &&
        (v.adjustmentType === "extension" || v.adjustmentType === "early_dropoff_refund") &&
        birr(v.amountDeltaETB, -10_000, 10_000) && oneOf(v.method, PAYMENT_METHODS) &&
        (v.status === "pending_redat" || v.status === "settled")
        ? {
            type: "addAdjustment",
            id: v.id,
            fareIntentId: v.fareIntentId,
            adjustmentType: v.adjustmentType,
            toStopId: v.toStopId,
            amountDeltaETB: v.amountDeltaETB,
            method: v.method,
            status: v.status,
          }
        : null;
    case "settleAdjustment":
      return str(v.fareIntentId) && str(v.adjustmentId) &&
        (v.refundMethod === undefined || oneOf(v.refundMethod, PAYMENT_METHODS))
        ? {
            type: "settleAdjustment",
            fareIntentId: v.fareIntentId,
            adjustmentId: v.adjustmentId,
            refundMethod: v.refundMethod,
          }
        : null;
    case "weraj":
      return seatId(v.seatId) ? { type: "weraj", seatId: v.seatId } : null;
    case "restoreSeat": {
      const seat = v.seat;
      return isObj(seat) && seatId(seat.seatId) && oneOf(seat.status, SEAT_STATUSES) &&
        (seat.destinationStop === null || str(seat.destinationStop))
        ? {
            type: "restoreSeat",
            seat: { seatId: seat.seatId, status: seat.status, destinationStop: seat.destinationStop },
          }
        : null;
    }
    case "revealBonus":
    case "hideBonus":
      return bonusId(v.seatId) ? { type: v.type, seatId: v.seatId } : null;
    default:
      return null;
  }
}
