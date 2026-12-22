/**
 * Server-side storage for the two shared demo taxis.
 *
 * - With Upstash Redis / Vercel KV env vars set, each room is one JSON key
 *   with a TTL that ends when the room's 10 minutes are up, so state survives
 *   serverless cold starts and every phone sees the same taxi.
 *   Writes are compare-and-set on `version` (a small Lua script), so two
 *   phones tapping at once can't overwrite each other.
 * - Without them (local dev), rooms live in this process's memory. On Vercel
 *   that is per-instance and NOT shared between phones; add Redis for demos.
 *
 * Mock only: no payment provider is called from here.
 */
import { BASE_SEAT_IDS } from "@/lib/routes";
import { applyAction, freshShared, type ShiftAction, type SharedShift } from "@/lib/shift-core";
import {
  DEMO_ROOMS,
  DEMO_TTL_MS,
  type DemoBackend,
  type DemoRoom,
  type RoomList,
  type RoomSnapshot,
} from "@/lib/demo-rooms";

interface RoomRecord {
  sessionId: string | null;
  version: number;
  startedAt: number | null;
  expiresAt: number | null;
  updatedAt: number;
  state: SharedShift;
}

// ---------------------------------------------------------------------------
// Backends
// ---------------------------------------------------------------------------

interface RedisConfig {
  url: string;
  token: string;
}

function redisConfig(): RedisConfig | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

export function backendName(): DemoBackend {
  return redisConfig() ? "redis" : "memory";
}

/** One Upstash REST command: POST the command as a JSON array. */
async function redis(cfg: RedisConfig, command: (string | number)[]): Promise<unknown> {
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  const body = (await res.json()) as { result?: unknown; error?: string };
  if (!res.ok || body.error) throw new Error(`redis ${command[0]}: ${body.error ?? res.status}`);
  return body.result;
}

/** Writes only if the stored version is still `expected` (0 = key absent). */
const CAS_SCRIPT = `
local cur = redis.call('GET', KEYS[1])
local v = 0
if cur then v = tonumber(cjson.decode(cur)['version']) or 0 end
if v ~= tonumber(ARGV[1]) then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'PX', ARGV[3])
return 1`;

const keyFor = (room: DemoRoom) => `iredat:demo-room:${room.roomId}`;

type MemoryStore = Map<string, RoomRecord>;
const memory: MemoryStore = ((globalThis as { __iredatDemoRooms?: MemoryStore }).__iredatDemoRooms ??=
  new Map());

// ---------------------------------------------------------------------------
// Records
// ---------------------------------------------------------------------------

function freshRecord(room: DemoRoom, version: number, now: number): RoomRecord {
  return {
    sessionId: null,
    version,
    startedAt: null,
    expiresAt: null,
    updatedAt: now,
    state: freshShared(room.taxiCode),
  };
}

/** A stored record past its 10 minutes reads as a fresh, idle taxi. */
function live(room: DemoRoom, rec: RoomRecord | null, now: number): RoomRecord {
  if (!rec) return freshRecord(room, 0, now);
  if (rec.expiresAt !== null && rec.expiresAt <= now) return freshRecord(room, rec.version, now);
  return rec;
}

async function read(room: DemoRoom, now: number): Promise<RoomRecord> {
  const cfg = redisConfig();
  if (!cfg) return live(room, memory.get(room.roomId) ?? null, now);
  const raw = await redis(cfg, ["GET", keyFor(room)]);
  let rec: RoomRecord | null = null;
  if (typeof raw === "string") {
    try {
      rec = JSON.parse(raw) as RoomRecord;
    } catch {
      rec = null;
    }
  }
  return live(room, rec, now);
}

/** Version-checked write. Returns false if another phone wrote first. */
async function write(room: DemoRoom, expected: number, next: RoomRecord, now: number) {
  const ttl = Math.max(1, (next.expiresAt ?? now + DEMO_TTL_MS) - now);
  const cfg = redisConfig();
  if (!cfg) {
    const cur = live(room, memory.get(room.roomId) ?? null, now);
    if (cur.version !== expected) return false;
    memory.set(room.roomId, next);
    return true;
  }
  const json = JSON.stringify(next);
  try {
    const ok = await redis(cfg, ["EVAL", CAS_SCRIPT, 1, keyFor(room), expected, json, ttl]);
    return ok === 1;
  } catch {
    // Scripting unavailable on this Redis: fall back to last-write-wins.
    await redis(cfg, ["SET", keyFor(room), json, "PX", ttl]);
    return true;
  }
}

function snapshot(room: DemoRoom, rec: RoomRecord, now: number, applied?: boolean): RoomSnapshot {
  return {
    roomId: room.roomId,
    sessionId: rec.sessionId,
    version: rec.version,
    updatedAt: rec.updatedAt,
    remainingMs: rec.expiresAt === null ? null : Math.max(0, rec.expiresAt - now),
    serverNow: now,
    backend: backendName(),
    state: rec.state,
    ...(applied === undefined ? {} : { applied }),
  };
}

/** Write attempts before giving up (phones retry a 503 on their next tick). */
const MAX_ATTEMPTS = 16;

/** Jittered backoff so a burst of phones tapping at once spreads out. */
const backoff = (attempt: number) =>
  attempt === 0 ? Promise.resolve() : new Promise((r) => setTimeout(r, Math.random() * 15 * Math.min(attempt, 6)));

function newSessionId() {
  return `s_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

// ---------------------------------------------------------------------------
// Public API (used by app/api/demo-sessions)
// ---------------------------------------------------------------------------

export async function getRoomSnapshot(room: DemoRoom): Promise<RoomSnapshot> {
  const now = Date.now();
  return snapshot(room, await read(room, now), now);
}

/**
 * Applies one ledger action. The first change to an idle taxi starts its
 * 10-minute clock; later changes never extend it.
 */
export async function applyRoomAction(room: DemoRoom, action: ShiftAction): Promise<RoomSnapshot> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    await backoff(attempt);
    const now = Date.now();
    const rec = await read(room, now);
    const nextState = applyAction(rec.state, action, now);
    if (nextState === rec.state) return snapshot(room, rec, now, false);
    const next: RoomRecord = {
      sessionId: rec.sessionId ?? newSessionId(),
      version: rec.version + 1,
      startedAt: rec.startedAt ?? now,
      expiresAt: rec.expiresAt ?? now + DEMO_TTL_MS,
      updatedAt: now,
      // Each demo taxi keeps its own plate, whatever code a phone typed.
      state: { ...nextState, taxiCode: room.taxiCode },
    };
    if (await write(room, rec.version, next, now)) return snapshot(room, next, now, true);
  }
  throw new Error("demo room busy");
}

/** Presenter reset: back to an idle, empty taxi (clock stopped). */
export async function resetRoom(room: DemoRoom): Promise<RoomSnapshot> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    await backoff(attempt);
    const now = Date.now();
    const rec = await read(room, now);
    const next = freshRecord(room, rec.version + 1, now);
    if (await write(room, rec.version, next, now)) return snapshot(room, next, now, true);
  }
  throw new Error("demo room busy");
}

export async function listRooms(): Promise<RoomList> {
  const now = Date.now();
  const rooms = await Promise.all(
    DEMO_ROOMS.map(async (room) => {
      const rec = await read(room, now);
      const visibleBonus = rec.state.bonusVisible.length;
      return {
        roomId: room.roomId,
        number: room.number,
        taxiCode: room.taxiCode,
        occupiedSeats: rec.state.seats.filter((s) => s.status !== "empty").length,
        totalSeats: BASE_SEAT_IDS.length + visibleBonus,
        remainingMs: rec.expiresAt === null ? null : Math.max(0, rec.expiresAt - now),
      };
    }),
  );
  return { rooms, backend: backendName(), ttlMs: DEMO_TTL_MS };
}
