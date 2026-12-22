/**
 * Shared demo taxis ("rooms") for group demos: several phones join the same
 * live taxi. Used by both the API routes and the browser store. UI-only
 * shapes; nothing here is part of the SPEC wire contract.
 */
import type { SharedShift } from "@/lib/shift-core";

export const DEMO_ROOMS = [
  { roomId: "demo-taxi-1", number: 1, taxiCode: "AA-4182" },
  { roomId: "demo-taxi-2", number: 2, taxiCode: "AA-7304" },
] as const;

export type DemoRoomId = (typeof DEMO_ROOMS)[number]["roomId"];
export type DemoRoom = (typeof DEMO_ROOMS)[number];

/** A room resets 10 minutes after its first trip or booking. */
export const DEMO_TTL_MS = 600_000;

export function getDemoRoom(id: string): DemoRoom | undefined {
  return DEMO_ROOMS.find((r) => r.roomId === id);
}

export type DemoBackend = "redis" | "memory";

/** GET/POST /api/demo-sessions/[roomId] response. */
export interface RoomSnapshot {
  roomId: DemoRoomId;
  /** Changes every time the room starts afresh (expiry or reset); null while idle. */
  sessionId: string | null;
  version: number;
  updatedAt: number;
  /** Milliseconds until the room resets; null while idle (clock not started). */
  remainingMs: number | null;
  /** Server clock when the snapshot was taken, to correct device clock skew. */
  serverNow: number;
  backend: DemoBackend;
  state: SharedShift;
  /** On POST: whether the action changed anything (false = refused / no-op). */
  applied?: boolean;
}

/** GET /api/demo-sessions entry. */
export interface RoomSummary {
  roomId: DemoRoomId;
  number: number;
  taxiCode: string;
  occupiedSeats: number;
  totalSeats: number;
  remainingMs: number | null;
}

export interface RoomList {
  rooms: RoomSummary[];
  backend: DemoBackend;
  ttlMs: number;
}
