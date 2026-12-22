"use client";

/**
 * Client-side mock ledger for the UI prototype.
 *
 * Two modes, same actions and the same `useShift()` snapshot:
 *
 * - **Solo** (default): state lives in localStorage and syncs across tabs on
 *   this device, so Passenger and Redat can be demoed side by side.
 * - **Shared demo taxi** (`joinDemoRoom`): several phones share one live taxi
 *   through `/api/demo-sessions/[roomId]`. Each action is applied here at
 *   once (optimistic), queued in an outbox and sent to the server in order;
 *   the server re-applies it with the same rules (`lib/shift-core.ts`). The
 *   tab polls every 2 s while visible. When the passenger simulates being
 *   offline, nothing is sent or fetched: actions wait in the outbox (kept in
 *   sessionStorage) and go out on reconnect.
 *
 * Device-only state (offline wallet, online toggle, offline queue) never
 * leaves the device. Nothing here talks to a payment provider.
 */
import { useSyncExternalStore } from "react";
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
import {
  getDemoRoom,
  type DemoBackend,
  type DemoRoom,
  type DemoRoomId,
  type RoomSnapshot,
} from "@/lib/demo-rooms";
import { SEAT_IDS } from "@/lib/routes";
import {
  applyAction,
  freshShared,
  INITIAL_DEVICE,
  sharedOf,
  type ShiftAction,
  type ShiftState,
} from "@/lib/shift-core";

export type { FareLanded, ShiftState } from "@/lib/shift-core";
export { bonusSeatInUse } from "@/lib/shift-core";

// v5: realistic Addis corridors (new routeIds / stop names). Older snapshots are ignored.
const STORAGE_KEY = "addis-fare:shift:v5";
/** localStorage: the demo taxi this device joined (shared by its tabs). */
const ROOM_KEY = "addis-fare:demo-room";
/** sessionStorage: this tab's last room snapshot + unsent actions. */
const ROOM_CACHE_KEY = "addis-fare:demo-room-cache:v1";
const POLL_MS = 2000;

export const INITIAL_STATE: ShiftState = { ...freshShared("AA-4182"), ...INITIAL_DEVICE };

// ---------------------------------------------------------------------------
// Store state
// ---------------------------------------------------------------------------

interface OutboxEntry {
  action: ShiftAction;
  /** Device clock when the action was taken (for the optimistic copy). */
  at: number;
}

type SyncStatus = "connecting" | "live" | "error";

interface RoomSync {
  room: DemoRoom;
  /** Last server snapshot; `lastLanded.at` already on this device's clock. */
  base: RoomSnapshot;
  outbox: OutboxEntry[];
  inflight: boolean;
  /** Device epoch ms when the room resets; null while the taxi is idle. */
  deadline: number | null;
  status: SyncStatus;
  /** How many times this tab saw the taxi start afresh (expiry or reset). */
  resets: number;
}

/** What the UI needs to show about the joined demo taxi. */
export interface DemoRoomView {
  roomId: DemoRoomId;
  number: number;
  taxiCode: string;
  deadline: number | null;
  status: SyncStatus | "offline";
  backend: DemoBackend | null;
  resets: number;
  unsent: number;
}

let local: ShiftState = INITIAL_STATE;
let room: RoomSync | null = null;
let loaded = false;
let view: ShiftState = INITIAL_STATE;
let roomView: DemoRoomView | null = null;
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

function placeholder(r: DemoRoom): RoomSnapshot {
  return {
    roomId: r.roomId,
    sessionId: null,
    version: -1,
    updatedAt: 0,
    remainingMs: null,
    serverNow: 0,
    backend: "memory",
    state: freshShared(r.taxiCode),
  };
}

function restoreRoom(r: DemoRoom): RoomSync {
  const sync: RoomSync = {
    room: r,
    base: placeholder(r),
    outbox: [],
    inflight: false,
    deadline: null,
    status: "connecting",
    resets: 0,
  };
  try {
    const raw = window.sessionStorage.getItem(ROOM_CACHE_KEY);
    const cached = raw ? (JSON.parse(raw) as Partial<RoomSync> & { roomId?: string }) : null;
    if (cached?.roomId === r.roomId && cached.base && Array.isArray(cached.outbox)) {
      sync.base = cached.base;
      sync.outbox = cached.outbox;
      sync.deadline = cached.deadline ?? null;
    }
  } catch {
    // No cache: the first poll fills it in.
  }
  return sync;
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isShiftState(parsed)) local = { ...INITIAL_STATE, ...parsed };
    }
    const r = getDemoRoom(window.localStorage.getItem(ROOM_KEY) ?? "");
    if (r) room = restoreRoom(r);
  } catch {
    // Storage unavailable or corrupt: keep the in-memory initial state.
  }
  recompute();
}

/** Rebuilds the cached snapshots. Pure: no clock reads (runs during render). */
function recompute() {
  if (!room) {
    view = local;
    roomView = null;
    return;
  }
  let shared = room.base.state;
  for (const e of room.outbox) shared = applyAction(shared, e.action, e.at);
  const { offlineBalanceETB, passengerOnline, offlineQueue } = local;
  view = { ...sharedOf(shared), offlineBalanceETB, passengerOnline, offlineQueue };
  roomView = {
    roomId: room.room.roomId,
    number: room.room.number,
    taxiCode: room.room.taxiCode,
    deadline: room.deadline,
    status: passengerOnline ? room.status : "offline",
    backend: room.base.version < 0 ? null : room.base.backend,
    resets: room.resets,
    unsent: room.outbox.length,
  };
}

function publish() {
  recompute();
  listeners.forEach((l) => l());
}

function persistLocal() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(local));
  } catch {
    // Ignore quota / private-mode errors; the demo still works in memory.
  }
}

function persistRoomCache() {
  if (!room) return;
  try {
    const { base, outbox, deadline } = room;
    window.sessionStorage.setItem(
      ROOM_CACHE_KEY,
      JSON.stringify({ roomId: room.room.roomId, base, outbox, deadline }),
    );
  } catch {
    // Cache is a convenience only.
  }
}

// ---------------------------------------------------------------------------
// Sync with /api/demo-sessions
// ---------------------------------------------------------------------------

/** Takes a server snapshot unless it's older than the one we have. */
function adopt(r: RoomSync, snap: RoomSnapshot, receivedAt: number) {
  if (room !== r) return;
  r.status = "live";
  const sameSession = snap.sessionId === r.base.sessionId;
  if (sameSession && snap.version <= r.base.version) return publish();
  if (!sameSession && r.base.sessionId !== null) {
    // The taxi expired or was reset: unsent actions belong to the old trip.
    r.resets += 1;
    r.outbox = [];
  }
  // Server time → this device's clock, so "fresh fare" checks survive skew.
  const offset = receivedAt - snap.serverNow;
  let lastLanded = snap.state.lastLanded;
  if (lastLanded) {
    lastLanded =
      view.lastLanded?.fareIntentId === lastLanded.fareIntentId
        ? view.lastLanded
        : { ...lastLanded, at: lastLanded.at + offset };
  }
  r.base = { ...snap, state: { ...snap.state, lastLanded } };
  r.deadline = snap.remainingMs === null ? null : receivedAt + snap.remainingMs;
  persistRoomCache();
  publish();
}

const roomUrl = (r: RoomSync) => `/api/demo-sessions/${r.room.roomId}`;
let polling = false;

async function poll() {
  const r = room;
  if (!r || polling || !local.passengerOnline) return;
  polling = true;
  try {
    const res = await fetch(roomUrl(r), { cache: "no-store" });
    if (res.status === 404) return leaveDemoRoom();
    if (!res.ok) throw new Error(String(res.status));
    adopt(r, (await res.json()) as RoomSnapshot, Date.now());
  } catch {
    if (room === r && r.status !== "error") {
      r.status = "error";
      publish();
    }
  } finally {
    polling = false;
  }
}

/** Sends queued actions one at a time, in order. */
async function flush() {
  const r = room;
  if (!r || r.inflight || !local.passengerOnline || r.outbox.length === 0) return;
  r.inflight = true;
  const entry = r.outbox[0];
  let ok = false;
  try {
    const res = await fetch(roomUrl(r), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: entry.action }),
    });
    if (room !== r) return;
    if (res.status === 404) return leaveDemoRoom();
    if (res.status === 400) {
      // Malformed for the server: drop it rather than retry forever.
      r.outbox = r.outbox.filter((e) => e !== entry);
      ok = true;
      return publish();
    }
    if (!res.ok) throw new Error(String(res.status));
    const snap = (await res.json()) as RoomSnapshot;
    // Refused (seat taken on another phone…) or applied: either way it's done.
    r.outbox = r.outbox.filter((e) => e !== entry);
    ok = true;
    persistRoomCache();
    adopt(r, snap, Date.now());
    publish();
  } catch {
    if (room === r) {
      r.status = "error";
      publish();
    }
  } finally {
    r.inflight = false;
    if (ok && room === r && r.outbox.length > 0) void flush();
  }
}

function syncNow() {
  if (!room) return;
  if (room.outbox.length > 0) void flush();
  else void poll();
}

let timer: ReturnType<typeof setInterval> | null = null;

function stopPolling() {
  if (timer !== null) clearInterval(timer);
  timer = null;
}

function startPolling() {
  stopPolling();
  if (!room || listeners.size === 0 || document.visibilityState === "hidden") return;
  syncNow();
  timer = setInterval(syncNow, POLL_MS);
}

function onVisibility() {
  if (document.visibilityState === "hidden") stopPolling();
  else startPolling();
}

// ---------------------------------------------------------------------------
// Subscription
// ---------------------------------------------------------------------------

function onStorage(e: StorageEvent) {
  if (e.key === STORAGE_KEY) {
    try {
      const parsed: unknown = e.newValue ? JSON.parse(e.newValue) : INITIAL_STATE;
      local = isShiftState(parsed) ? { ...INITIAL_STATE, ...parsed } : INITIAL_STATE;
    } catch {
      local = INITIAL_STATE;
    }
    publish();
    if (local.passengerOnline) syncNow();
  } else if (e.key === ROOM_KEY) {
    // Another tab on this device joined or left a demo taxi.
    const r = getDemoRoom(e.newValue ?? "");
    if (r?.roomId === room?.room.roomId) return;
    room = r ? restoreRoom(r) : null;
    publish();
    startPolling();
  }
}

function subscribe(listener: () => void) {
  // Hydration subscribes before any client getSnapshot(), so read storage
  // (and the joined demo taxi) here, or polling would never start.
  load();
  listeners.add(listener);
  if (listeners.size === 1) {
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisibility);
    startPolling();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisibility);
      stopPolling();
    }
  };
}

function getSnapshot() {
  load();
  return view;
}

function getServerSnapshot() {
  return INITIAL_STATE;
}

export function useShift(): ShiftState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** The joined demo taxi, or null in solo mode. */
export function useDemoRoom(): DemoRoomView | null {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return roomView;
    },
    () => null,
  );
}

// ---------------------------------------------------------------------------
// Demo taxi membership (call from event handlers)
// ---------------------------------------------------------------------------

export function joinDemoRoom(roomId: DemoRoomId) {
  load();
  const r = getDemoRoom(roomId);
  if (!r || room?.room.roomId === roomId) return;
  room = restoreRoom(r);
  try {
    window.localStorage.setItem(ROOM_KEY, roomId);
  } catch {
    // Membership just won't carry to other tabs.
  }
  publish();
  startPolling();
  const sync = room;
  void fetch("/api/demo-sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "join", roomId }),
  })
    .then((res) => (res.ok ? (res.json() as Promise<RoomSnapshot>) : null))
    .then((snap) => snap && adopt(sync, snap, Date.now()))
    .catch(() => undefined);
}

/** Back to the solo, this-device-only demo. */
export function leaveDemoRoom() {
  load();
  room = null;
  stopPolling();
  try {
    window.localStorage.removeItem(ROOM_KEY);
    window.sessionStorage.removeItem(ROOM_CACHE_KEY);
  } catch {
    // Nothing to clean.
  }
  publish();
}

/** Presenter reset: empties a demo taxi for every phone in it. */
export async function resetDemoRoom(roomId: DemoRoomId): Promise<boolean> {
  load();
  const r = room?.room.roomId === roomId ? room : null;
  if (r) {
    r.outbox = [];
    publish();
  }
  try {
    const res = await fetch("/api/demo-sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset", roomId }),
    });
    if (!res.ok) return false;
    const snap = (await res.json()) as RoomSnapshot;
    if (r) adopt(r, snap, Date.now());
    return true;
  } catch {
    return false;
  }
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

/**
 * Applies an action here and, in a demo taxi, queues it for the server.
 * Returns false when the ledger refuses it (seat taken, already settled…).
 */
function dispatch(action: ShiftAction): boolean {
  load();
  const at = Date.now();
  if (!room) {
    const next = applyAction(local, action, at);
    if (next === local) return false;
    local = next;
    persistLocal();
    publish();
    return true;
  }
  if (applyAction(view, action, at) === view) return false;
  room.outbox.push({ action, at });
  persistRoomCache();
  publish();
  void flush();
  return true;
}

/**
 * New record IDs. Solo: sequential (`fare_0007`). In a shared taxi several
 * phones create records at once, so IDs get a random suffix instead.
 */
function mintId(prefix: string): string {
  load();
  if (room) return `${prefix}_${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 6)}`;
  return `${prefix}_${String(local.seq).padStart(4, "0")}`;
}

function setDevice(update: (s: ShiftState) => Partial<ShiftState>) {
  load();
  const { offlineBalanceETB, passengerOnline, offlineQueue } = { ...local, ...update(view) };
  local = { ...local, offlineBalanceETB, passengerOnline, offlineQueue };
  persistLocal();
  publish();
}

export function setBoarding(taxiCode: string, routeId: string) {
  // A demo taxi keeps its own plate.
  dispatch({ type: "board", taxiCode: room ? room.room.taxiCode : taxiCode, routeId });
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
  const id = mintId("fare");
  if (!dispatch({ type: "createFare", id, ...input })) return null;
  return view.fares.find((f) => f.id === id) ?? null;
}

/**
 * Settles a pending fare in the mock ledger. `paid` marks the seat
 * paid_digital / paid_cash; `failed` frees the seat and drops any change record.
 */
export function settleFare(fareIntentId: string, outcome: "paid" | "failed") {
  dispatch({ type: "settleFare", fareIntentId, outcome });
}

export interface NewChangeInput {
  fareIntentId: string;
  cashReceivedETB: number;
  recipientPhone: string;
  payoutMethod: PayoutMethod;
}

/** Creates a `pending` simulated change payout for a cash fare. */
export function createChangeRecord(input: NewChangeInput): CashChangeRecord | null {
  const id = mintId("change");
  if (!dispatch({ type: "createChange", id, ...input })) return null;
  return view.changes.find((c) => c.id === id) ?? null;
}

/** Marks a change payout `sent` in the mock ledger. No money moves. */
export function markChangeSent(changeId: string) {
  dispatch({ type: "markChangeSent", changeId });
}

export interface NewAdjustmentInput {
  fareIntentId: string;
  type: AdjustmentType;
  toStopId: string;
  amountDeltaETB: number;
  method: PaymentMethod;
  status: FareAdjustment["status"];
}

/**
 * Appends an extension / early drop-off to a paid fare. The fare's own fields
 * are never changed; the seat's destination follows the new stop.
 */
export function addAdjustment(input: NewAdjustmentInput): FareAdjustment | null {
  const id = mintId("adj");
  const { type, ...rest } = input;
  if (!dispatch({ type: "addAdjustment", id, adjustmentType: type, ...rest })) return null;
  const fare = view.fares.find((f) => f.id === input.fareIntentId);
  return fare?.adjustments.find((a) => a.id === id) ?? null;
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
  dispatch({ type: "settleAdjustment", fareIntentId, adjustmentId, refundMethod: opts.refundMethod });
}

/** "Weraj" — passenger got off: free the seat. Fare history is kept for totals. */
export function weraj(seatId: SeatId) {
  dispatch({ type: "weraj", seatId });
}

/**
 * Simulated offline payment: deduct the stored offline balance and queue the
 * pending fare. It settles to `paid` when the passenger device reconnects.
 */
export function payFromOfflineBalance(fareIntentId: string): boolean {
  load();
  const fare = view.fares.find((f) => f.id === fareIntentId);
  if (!fare || fare.status !== "pending" || fare.paymentMethod === "cash") return false;
  if (local.offlineBalanceETB < fare.amountETB) return false;
  setDevice((s) => ({
    offlineBalanceETB: s.offlineBalanceETB - fare.amountETB,
    offlineQueue: [...s.offlineQueue, fare.id],
  }));
  return true;
}

/** Undo for an accidental Weraj tap: put the previous seat state back. */
export function restoreSeat(seat: SeatState) {
  dispatch({ type: "restoreSeat", seat });
}

export function setPassengerOnline(online: boolean) {
  load();
  const queued = online ? local.offlineQueue : [];
  setDevice((s) => ({ passengerOnline: online, offlineQueue: online ? [] : s.offlineQueue }));
  queued.forEach((id) => settleFare(id, "paid"));
  // Back online in a demo taxi: send what waited and catch up.
  if (online) syncNow();
}

export function adjustOfflineBalance(deltaETB: number) {
  setDevice((s) => ({ offlineBalanceETB: Math.max(0, s.offlineBalanceETB + deltaETB) }));
}

// ---------------------------------------------------------------------------
// Bonus seats (B1 / B2)
// ---------------------------------------------------------------------------

export function revealBonusSeat(id: BonusSeatId) {
  dispatch({ type: "revealBonus", seatId: id });
}

/** Hides a bonus seat. Returns `false` (and changes nothing) if it's in use. */
export function hideBonusSeat(id: BonusSeatId): boolean {
  return dispatch({ type: "hideBonus", seatId: id });
}

/**
 * Clears the shift. In a demo taxi this resets the taxi for every phone in it
 * (same as the presenter's Reset); the device's offline wallet resets too.
 */
export function resetShift() {
  load();
  if (room) {
    const id = room.room.roomId;
    setDevice(() => INITIAL_DEVICE);
    void resetDemoRoom(id);
    return;
  }
  local = { ...INITIAL_STATE, taxiCode: local.taxiCode, routeId: local.routeId, seq: local.seq };
  persistLocal();
  publish();
}
