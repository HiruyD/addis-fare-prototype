"use client";

/**
 * Client-side mock ledger for the UI prototype.
 *
 * - Every record uses the shared wire types from lib/contracts.ts unchanged.
 * - Nothing here talks to a payment provider. "paid" and "sent" are simulated.
 * - State is persisted to localStorage and synced across tabs, so Passenger
 *   and Redat can be demoed side by side in two windows.
 * - When `feat/ledger-sim` lands its API handlers, these actions are the seam
 *   to swap for fetch calls; the record shapes should not need to change.
 */
import { useSyncExternalStore } from "react";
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
import { isBonusSeat, ROUTES, SEAT_IDS } from "@/lib/routes";

/** UI-only metadata about the most recent fare that landed (not a wire type). */
export interface FareLanded {
  fareIntentId: string;
  seatId: SeatId;
  amountETB: number;
  paymentMethod: PaymentMethod;
  destinationStop: string;
  /** Epoch ms, set inside an event handler. */
  at: number;
}

export interface ShiftState {
  taxiCode: string;
  routeId: string;
  seats: SeatState[];
  fares: FareIntent[];
  changes: CashChangeRecord[];
  lastLanded: FareLanded | null;
  /** Simulated passenger offline wallet (ETB, whole birr). */
  offlineBalanceETB: number;
  passengerOnline: boolean;
  /** Fare IDs paid from the offline balance while offline; settle on reconnect. */
  offlineQueue: string[];
  /** Bonus seats the Redat has revealed. Hidden bonus seats can't be booked. */
  bonusVisible: BonusSeatId[];
  seq: number;
}

// v5: realistic Addis corridors (new routeIds / stop names). Older snapshots are ignored.
const STORAGE_KEY = "addis-fare:shift:v5";

function emptySeats(): SeatState[] {
  return SEAT_IDS.map((seatId) => ({ seatId, status: "empty", destinationStop: null }));
}

export const INITIAL_STATE: ShiftState = {
  taxiCode: "AA-4182",
  routeId: ROUTES[0].routeId,
  seats: emptySeats(),
  fares: [],
  changes: [],
  lastLanded: null,
  offlineBalanceETB: 150,
  passengerOnline: true,
  offlineQueue: [],
  bonusVisible: [],
  seq: 1,
};

let state: ShiftState = INITIAL_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function isShiftState(v: unknown): v is ShiftState {
  if (!v || typeof v !== "object") return false;
  const s = v as Partial<ShiftState>;
  return (
    typeof s.taxiCode === "string" &&
    typeof s.routeId === "string" &&
    Array.isArray(s.seats) &&
    s.seats.length === SEAT_IDS.length &&
    Array.isArray(s.fares) &&
    Array.isArray(s.changes) &&
    Array.isArray(s.bonusVisible) &&
    typeof s.seq === "number"
  );
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isShiftState(parsed)) state = { ...INITIAL_STATE, ...parsed };
    }
  } catch {
    // Storage unavailable or corrupt: keep the in-memory initial state.
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function setState(updater: (s: ShiftState) => ShiftState) {
  load();
  state = updater(state);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota / private-mode errors; the demo still works in memory.
  }
  emit();
}

function onStorage(e: StorageEvent) {
  if (e.key !== STORAGE_KEY) return;
  try {
    const parsed: unknown = e.newValue ? JSON.parse(e.newValue) : INITIAL_STATE;
    state = isShiftState(parsed) ? { ...INITIAL_STATE, ...parsed } : INITIAL_STATE;
  } catch {
    state = INITIAL_STATE;
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  load();
  return state;
}

function getServerSnapshot() {
  return INITIAL_STATE;
}

export function useShift(): ShiftState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// ---------------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------------

export interface ShiftTotals {
  /** Gross takings: paid fares + settled extensions, by how they were paid. */
  digitalETB: number;
  digitalCount: number;
  cashETB: number;
  cashCount: number;
  /** Fares still awaiting payment. */
  pendingFaresCount: number;
  /** Extensions / early drop-offs waiting for the Redat. */
  pendingAdjustmentsCount: number;
  pendingChangeETB: number;
  pendingChangeCount: number;
  /** Settled early-drop-off refunds, logged separately from gross fares. */
  refundsETB: number;
  refundCashETB: number;
  refundDigitalETB: number;
}

export function computeTotals(s: ShiftState): ShiftTotals {
  const paid = s.fares.filter((f) => f.status === "paid");
  const digital = paid.filter((f) => f.paymentMethod !== "cash");
  const cash = paid.filter((f) => f.paymentMethod === "cash");
  const adjustments = paid.flatMap((f) => f.adjustments);
  const settled = adjustments.filter((a) => a.status === "settled");
  const ext = settled.filter((a) => a.type === "extension");
  const refunds = settled.filter((a) => a.type === "early_dropoff_refund" && a.amountDeltaETB < 0);
  const pendingChange = s.changes.filter((c) => c.status === "pending");
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  // Refunds are stored as negative deltas; report them as positive amounts.
  // (Negate each value, not the sum: -sum([]) would be -0 and render "-0".)
  const refundCashETB = sum(refunds.filter((a) => a.method === "cash").map((a) => -a.amountDeltaETB));
  const refundDigitalETB = sum(refunds.filter((a) => a.method !== "cash").map((a) => -a.amountDeltaETB));
  return {
    digitalETB:
      sum(digital.map((f) => f.amountETB)) +
      sum(ext.filter((a) => a.method !== "cash").map((a) => a.amountDeltaETB)),
    digitalCount: digital.length,
    cashETB:
      sum(cash.map((f) => f.amountETB)) +
      sum(ext.filter((a) => a.method === "cash").map((a) => a.amountDeltaETB)),
    cashCount: cash.length,
    pendingFaresCount: s.fares.filter((f) => f.status === "pending").length,
    pendingAdjustmentsCount: adjustments.filter((a) => a.status === "pending_redat").length,
    pendingChangeETB: sum(pendingChange.map((c) => c.changeDueETB)),
    pendingChangeCount: pendingChange.length,
    refundsETB: refundCashETB + refundDigitalETB,
    refundCashETB,
    refundDigitalETB,
  };
}

export function fareForSeat(s: ShiftState, seatId: SeatId): FareIntent | undefined {
  // Most recent fare for the seat that is still pending or paid.
  for (let i = s.fares.length - 1; i >= 0; i--) {
    const f = s.fares[i];
    if (f.seatId === seatId && f.status !== "failed") return f;
  }
  return undefined;
}

export function changeForFare(s: ShiftState, fareIntentId: string) {
  return s.changes.find((c) => c.fareIntentId === fareIntentId);
}

// ---------------------------------------------------------------------------
// Actions (call from event handlers only: they read the clock)
// ---------------------------------------------------------------------------

function updateSeat(seats: SeatState[], next: SeatState): SeatState[] {
  return seats.map((seat) => (seat.seatId === next.seatId ? next : seat));
}

export function setBoarding(taxiCode: string, routeId: string) {
  setState((s) => ({ ...s, taxiCode, routeId }));
}

export interface NewFareInput {
  seatId: SeatId;
  originStop: string;
  destinationStop: string;
  amountETB: number;
  paymentMethod: PaymentMethod;
}

/**
 * Creates a `pending` FareIntent and marks the seat `pending`. Returns the
 * intent, or `null` if the seat is taken or is a bonus seat that is hidden.
 */
export function createFareIntent(input: NewFareInput): FareIntent | null {
  let created: FareIntent | null = null;
  setState((s) => {
    const seat = s.seats.find((x) => x.seatId === input.seatId);
    if (!seat || seat.status !== "empty") return s;
    if (isBonusSeat(input.seatId) && !s.bonusVisible.includes(input.seatId)) return s;
    const intent: FareIntent = {
      id: `fare_${String(s.seq).padStart(4, "0")}`,
      taxiCode: s.taxiCode,
      routeId: s.routeId,
      originStop: input.originStop,
      destinationStop: input.destinationStop,
      amountETB: input.amountETB,
      seatId: input.seatId,
      paymentMethod: input.paymentMethod,
      status: "pending",
      createdAt: new Date().toISOString(),
      adjustments: [],
    };
    created = intent;
    return {
      ...s,
      seq: s.seq + 1,
      fares: [...s.fares, intent],
      seats: updateSeat(s.seats, {
        seatId: input.seatId,
        status: "pending",
        destinationStop: input.destinationStop,
      }),
    };
  });
  return created;
}

/**
 * Settles a pending fare in the mock ledger. `paid` marks the seat
 * paid_digital / paid_cash; `failed` frees the seat and drops any change record.
 */
export function settleFare(fareIntentId: string, outcome: "paid" | "failed") {
  setState((s) => {
    const fare = s.fares.find((f) => f.id === fareIntentId);
    if (!fare || fare.status !== "pending") return s;
    const settled: FareIntent = { ...fare, status: outcome };
    const fares = s.fares.map((f) => (f.id === fareIntentId ? settled : f));
    if (outcome === "failed") {
      return {
        ...s,
        fares,
        changes: s.changes.filter((c) => c.fareIntentId !== fareIntentId),
        seats: updateSeat(s.seats, {
          seatId: fare.seatId,
          status: "empty",
          destinationStop: null,
        }),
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
        at: Date.now(),
      },
    };
  });
}

export interface NewChangeInput {
  fareIntentId: string;
  cashReceivedETB: number;
  recipientPhone: string;
  payoutMethod: PayoutMethod;
}

/** Creates a `pending` simulated change payout for a cash fare. */
export function createChangeRecord(input: NewChangeInput): CashChangeRecord | null {
  let created: CashChangeRecord | null = null;
  setState((s) => {
    const fare = s.fares.find((f) => f.id === input.fareIntentId);
    if (!fare || fare.paymentMethod !== "cash") return s;
    if (input.cashReceivedETB < fare.amountETB) return s;
    const record: CashChangeRecord = {
      id: `change_${String(s.seq).padStart(4, "0")}`,
      fareIntentId: fare.id,
      cashReceivedETB: input.cashReceivedETB,
      fareAmountETB: fare.amountETB,
      changeDueETB: input.cashReceivedETB - fare.amountETB,
      recipientPhone: input.recipientPhone,
      payoutMethod: input.payoutMethod,
      status: "pending",
    };
    created = record;
    return {
      ...s,
      seq: s.seq + 1,
      changes: [...s.changes.filter((c) => c.fareIntentId !== fare.id), record],
    };
  });
  return created;
}

/** Marks a change payout `sent` in the mock ledger. No money moves. */
export function markChangeSent(changeId: string) {
  setState((s) => {
    const rec = s.changes.find((c) => c.id === changeId);
    const fare = rec && s.fares.find((f) => f.id === rec.fareIntentId);
    // Change can only be sent once the Redat has accepted the cash.
    if (!rec || rec.status !== "pending" || fare?.status !== "paid") return s;
    return {
      ...s,
      changes: s.changes.map((c) => (c.id === changeId ? { ...c, status: "sent" } : c)),
    };
  });
}

export interface NewAdjustmentInput {
  fareIntentId: string;
  type: AdjustmentType;
  toStopId: string;
  amountDeltaETB: number;
  method: PaymentMethod;
  status: FareAdjustment["status"];
}

function landedFrom(fare: FareIntent, a: FareAdjustment): FareLanded {
  return {
    fareIntentId: a.id,
    seatId: fare.seatId,
    amountETB: a.amountDeltaETB,
    paymentMethod: a.method,
    destinationStop: a.toStopId,
    at: Date.now(),
  };
}

/**
 * Appends an extension / early drop-off to a paid fare. The fare's own fields
 * are never changed; the seat's destination follows the new stop.
 */
export function addAdjustment(input: NewAdjustmentInput): FareAdjustment | null {
  let created: FareAdjustment | null = null;
  setState((s) => {
    const fare = s.fares.find((f) => f.id === input.fareIntentId);
    if (!fare || fare.status !== "paid") return s;
    if (fare.adjustments.some((a) => a.status === "pending_redat")) return s;
    const adj: FareAdjustment = {
      id: `adj_${String(s.seq).padStart(4, "0")}`,
      type: input.type,
      fromStopId: currentDestination(fare),
      toStopId: input.toStopId,
      amountDeltaETB: input.amountDeltaETB,
      method: input.method,
      status: input.status,
      createdAt: new Date().toISOString(),
    };
    created = adj;
    const updated: FareIntent = { ...fare, adjustments: [...fare.adjustments, adj] };
    const seat = s.seats.find((x) => x.seatId === fare.seatId);
    const seats =
      seat && seat.status !== "empty"
        ? updateSeat(s.seats, { ...seat, destinationStop: input.toStopId })
        : s.seats;
    const landed = adj.type === "extension" && adj.status === "settled" && adj.amountDeltaETB > 0;
    return {
      ...s,
      seq: s.seq + 1,
      fares: s.fares.map((f) => (f.id === fare.id ? updated : f)),
      seats,
      lastLanded: landed ? landedFrom(fare, adj) : s.lastLanded,
    };
  });
  return created;
}

/**
 * Redat settles a pending adjustment: accepts cash for an extension, or pays
 * an early-drop-off refund (cash from the drawer, or a simulated digital
 * reversal). A refunded passenger has got off, so their seat is freed.
 */
export function settleAdjustment(
  fareIntentId: string,
  adjustmentId: string,
  opts: { refundMethod?: PaymentMethod } = {},
) {
  setState((s) => {
    const fare = s.fares.find((f) => f.id === fareIntentId);
    const adj = fare?.adjustments.find((a) => a.id === adjustmentId);
    if (!fare || !adj || adj.status !== "pending_redat") return s;
    const done: FareAdjustment = {
      ...adj,
      status: "settled",
      method: adj.type === "early_dropoff_refund" ? (opts.refundMethod ?? adj.method) : adj.method,
    };
    const updated: FareIntent = {
      ...fare,
      adjustments: fare.adjustments.map((a) => (a.id === adj.id ? done : a)),
    };
    const seats =
      done.type === "early_dropoff_refund"
        ? updateSeat(s.seats, { seatId: fare.seatId, status: "empty", destinationStop: null })
        : s.seats;
    return {
      ...s,
      fares: s.fares.map((f) => (f.id === fare.id ? updated : f)),
      seats,
      lastLanded: done.type === "extension" ? landedFrom(fare, done) : s.lastLanded,
    };
  });
}

/** "Weraj" — passenger got off: free the seat. Fare history is kept for totals. */
export function weraj(seatId: SeatId) {
  setState((s) => ({
    ...s,
    seats: updateSeat(s.seats, { seatId, status: "empty", destinationStop: null }),
  }));
}

/**
 * Simulated offline payment: deduct the stored offline balance and queue the
 * pending fare. It settles to `paid` when the passenger device reconnects.
 */
export function payFromOfflineBalance(fareIntentId: string): boolean {
  let ok = false;
  setState((s) => {
    const fare = s.fares.find((f) => f.id === fareIntentId);
    if (!fare || fare.status !== "pending" || fare.paymentMethod === "cash") return s;
    if (s.offlineBalanceETB < fare.amountETB) return s;
    ok = true;
    return {
      ...s,
      offlineBalanceETB: s.offlineBalanceETB - fare.amountETB,
      offlineQueue: [...s.offlineQueue, fare.id],
    };
  });
  return ok;
}

/** Undo for an accidental Weraj tap: put the previous seat state back. */
export function restoreSeat(seat: SeatState) {
  setState((s) => {
    const current = s.seats.find((x) => x.seatId === seat.seatId);
    if (current?.status !== "empty") return s;
    // A bonus seat hidden in the meantime is revealed again with its rider.
    const id = seat.seatId;
    const bonusVisible =
      isBonusSeat(id) && !s.bonusVisible.includes(id) ? [...s.bonusVisible, id] : s.bonusVisible;
    return { ...s, seats: updateSeat(s.seats, seat), bonusVisible };
  });
}

export function setPassengerOnline(online: boolean) {
  const queued = online ? getSnapshot().offlineQueue : [];
  setState((s) => ({ ...s, passengerOnline: online, offlineQueue: online ? [] : s.offlineQueue }));
  queued.forEach((id) => settleFare(id, "paid"));
}

export function adjustOfflineBalance(deltaETB: number) {
  setState((s) => ({
    ...s,
    offlineBalanceETB: Math.max(0, s.offlineBalanceETB + deltaETB),
  }));
}

// ---------------------------------------------------------------------------
// Bonus seats (B1 / B2)
// ---------------------------------------------------------------------------

/**
 * A bonus seat is "in use" while anyone is on or booking it (seat not empty,
 * including offline-queued fares) or a trip change on it awaits the Redat.
 * Such a seat must stay visible.
 */
export function bonusSeatInUse(s: ShiftState, id: BonusSeatId): boolean {
  const seat = s.seats.find((x) => x.seatId === id);
  if (seat && seat.status !== "empty") return true;
  return s.fares.some(
    (f) =>
      f.seatId === id &&
      (f.status === "pending" || f.adjustments.some((a) => a.status === "pending_redat")),
  );
}

export function revealBonusSeat(id: BonusSeatId) {
  setState((s) => (s.bonusVisible.includes(id) ? s : { ...s, bonusVisible: [...s.bonusVisible, id] }));
}

/** Hides a bonus seat. Returns `false` (and changes nothing) if it's in use. */
export function hideBonusSeat(id: BonusSeatId): boolean {
  let ok = false;
  setState((s) => {
    if (!s.bonusVisible.includes(id) || bonusSeatInUse(s, id)) return s;
    ok = true;
    return { ...s, bonusVisible: s.bonusVisible.filter((x) => x !== id) };
  });
  return ok;
}

export function resetShift() {
  setState((s) => ({
    ...INITIAL_STATE,
    taxiCode: s.taxiCode,
    routeId: s.routeId,
    seq: s.seq,
  }));
}
