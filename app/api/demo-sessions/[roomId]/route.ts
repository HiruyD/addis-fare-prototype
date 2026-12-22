import { connection } from "next/server";
import { getDemoRoom } from "@/lib/demo-rooms";
import { parseAction } from "@/lib/shift-core";
import { applyRoomAction, getRoomSnapshot, resetRoom } from "@/lib/server/demo-room-store";

/**
 * One shared demo taxi (mock ledger; "paid" / "sent" are simulated).
 *
 * GET           → current snapshot + version / updatedAt / remainingMs.
 * POST or PUT   { action: ShiftAction } → applies it (seat bookings, cash
 *               accept/decline, walk-ins, change, bonus-seat toggles, Weraj,
 *               extensions, early drop-off refunds) and returns the snapshot
 *               with `applied` false when the ledger refused it.
 *               { action: { type: "reset" } } empties the taxi.
 */
export async function GET(_request: Request, ctx: { params: Promise<{ roomId: string }> }) {
  await connection();
  const room = getDemoRoom((await ctx.params).roomId);
  if (!room) return Response.json({ error: "unknown_room" }, { status: 404 });
  return Response.json(await getRoomSnapshot(room), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request, ctx: { params: Promise<{ roomId: string }> }) {
  await connection();
  const room = getDemoRoom((await ctx.params).roomId);
  if (!room) return Response.json({ error: "unknown_room" }, { status: 404 });
  const body: unknown = await request.json().catch(() => null);
  const raw = (body as { action?: unknown } | null)?.action;
  if ((raw as { type?: unknown } | undefined)?.type === "reset") {
    return Response.json(await resetRoom(room));
  }
  const action = parseAction(raw);
  if (!action) return Response.json({ error: "bad_action" }, { status: 400 });
  try {
    return Response.json(await applyRoomAction(room, action));
  } catch {
    return Response.json({ error: "busy" }, { status: 503 });
  }
}

export const PUT = POST;
