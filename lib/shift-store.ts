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
import type {
  CashChangeRecord,
  FareIntent,
  PaymentMethod,
  PayoutMethod,
  SeatId,
  SeatState,
} from "@/lib/contracts";
import { ROUTES, SEAT_IDS } from "@/lib/routes";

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
  seq: number;
}

// v2: 15-seat manifest. Older 14-seat snapshots are ignored.
const STORAGE_KEY = "addis-fare:shift:v2";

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
  digitalETB: number;
  digitalCount: number;
  cashETB: number;
  cashCount: number;
  pendingFaresCount: number;
  pendingChangeETB: number;
  pendingChangeCount: number;
}

export function computeTotals(s: ShiftState): ShiftTotals {
  const paid = s.fares.filter((f) => f.status === "paid");
  const digital = paid.filter((f) => f.paymentMethod !== "cash");
  const cash = paid.filter((f) => f.paymentMethod === "cash");
  const pendingChange = s.changes.filter((c) => c.status === "pending");
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  return {
    digitalETB: sum(digital.map((f) => f.amountETB)),
    digitalCount: digital.length,
    cashETB: sum(cash.map((f) => f.amountETB)),
    cashCount: cash.length,
    pendingFaresCount: s.fares.filter((f) => f.status === "pending").length,
    pendingChangeETB: sum(pendingChange.map((c) => c.changeDueETB)),
    pendingChangeCount: pendingChange.length,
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

/** Creates a `pending` FareIntent and marks the seat `pending`. Returns the intent. */
export function createFareIntent(input: NewFareInput): FareIntent {
  let created!: FareIntent;
  setState((s) => {
    created = {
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
    };
    return {
      ...s,
      seq: s.seq + 1,
      fares: [...s.fares, created],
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
    return { ...s, seats: updateSeat(s.seats, seat) };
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

export function resetShift() {
  setState((s) => ({
    ...INITIAL_STATE,
    taxiCode: s.taxiCode,
    routeId: s.routeId,
    seq: s.seq,
  }));
}
