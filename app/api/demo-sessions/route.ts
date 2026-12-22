import { connection } from "next/server";
import { getDemoRoom } from "@/lib/demo-rooms";
import { getRoomSnapshot, listRooms, resetRoom } from "@/lib/server/demo-room-store";

/**
 * Shared demo taxis (mock). No payment provider is called.
 *
 * GET  → both rooms with live seat counts and remaining time.
 * POST { action: "join" | "create" | "reset", roomId } → that room's snapshot.
 *   join / create return the room as it is (an idle room's 10-minute clock
 *   starts with its first trip or booking); reset empties it for everyone.
 */
export async function GET() {
  await connection();
  return Response.json(await listRooms(), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  await connection();
  const body: unknown = await request.json().catch(() => null);
  const { action, roomId } = (body ?? {}) as { action?: unknown; roomId?: unknown };
  const room = typeof roomId === "string" ? getDemoRoom(roomId) : undefined;
  if (!room) return Response.json({ error: "unknown_room" }, { status: 404 });
  if (action === "join" || action === "create") {
    return Response.json(await getRoomSnapshot(room), { headers: { "Cache-Control": "no-store" } });
  }
  if (action === "reset") return Response.json(await resetRoom(room));
  return Response.json({ error: "bad_action" }, { status: 400 });
}
