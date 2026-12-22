"use client";

import { useState } from "react";
import { DEMO_ROOMS, DEMO_TTL_MS, type DemoRoomId } from "@/lib/demo-rooms";
import { formatCountdown } from "@/lib/format";
import { BASE_SEAT_IDS } from "@/lib/routes";
import {
  joinDemoRoom,
  leaveDemoRoom,
  resetDemoRoom,
  useDemoRoom,
  useShift,
} from "@/lib/shift-store";
import { useT } from "@/lib/useI18n";
import { useNow } from "@/lib/useNow";
import { useDemoRooms } from "./useDemoRooms";

/**
 * "Choose demo taxi": the two shared taxis with live seat counts and time
 * left, plus the solo (this phone only) demo. Each taxi has a small Reset for
 * the presenter. The joined taxi shows this phone's own live view, so a tap
 * shows up here at once.
 */
export function DemoTaxiPicker({
  onChosen,
  className = "",
}: {
  onChosen?: () => void;
  className?: string;
}) {
  const t = useT();
  const joined = useDemoRoom();
  const shift = useShift();
  const now = useNow();
  const { data, error, reload } = useDemoRooms(true);
  const [resetting, setResetting] = useState<DemoRoomId | null>(null);
  const [resetError, setResetError] = useState(false);

  async function reset(roomId: DemoRoomId, label: string) {
    if (!window.confirm(t.demo.resetConfirm(label))) return;
    setResetting(roomId);
    setResetError(false);
    const ok = await resetDemoRoom(roomId);
    setResetting(null);
    setResetError(!ok);
    reload();
  }

  function choose(roomId: DemoRoomId | null) {
    if (roomId) joinDemoRoom(roomId);
    else leaveDemoRoom();
    onChosen?.();
  }

  const backend = joined?.backend ?? data?.list.backend ?? null;

  return (
    <section
      aria-labelledby="demo-taxi-title"
      className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}
    >
      <h2 id="demo-taxi-title" className="text-base font-semibold text-slate-950">
        {t.demo.title}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">{t.demo.intro}</p>

      <div role="radiogroup" aria-labelledby="demo-taxi-title" className="mt-3 space-y-2">
        {DEMO_ROOMS.map((room) => {
          const label = t.demo.taxi(room.taxiCode, room.number);
          const isJoined = joined?.roomId === room.roomId;
          const summary = data?.list.rooms.find((r) => r.roomId === room.roomId);
          // The joined taxi uses this phone's live (optimistic) view.
          const taken = isJoined
            ? shift.seats.filter((s) => s.status !== "empty").length
            : (summary?.occupiedSeats ?? 0);
          const total = isJoined
            ? BASE_SEAT_IDS.length + shift.bonusVisible.length
            : (summary?.totalSeats ?? BASE_SEAT_IDS.length);
          const deadline = isJoined
            ? joined.deadline
            : summary && summary.remainingMs !== null && data
              ? data.receivedAt + summary.remainingMs
              : null;
          const time =
            deadline === null
              ? t.demo.available(formatCountdown(DEMO_TTL_MS))
              : t.demo.left(now ? formatCountdown(deadline - now) : "--:--");
          const active = deadline !== null || taken > 0;
          return (
            <div
              key={room.roomId}
              className={`flex items-stretch gap-2 rounded-xl border p-1 ${
                isJoined ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white"
              }`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={isJoined}
                onClick={() => choose(room.roomId)}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50"
              >
                <span
                  aria-hidden
                  className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${
                    isJoined ? "border-blue-700" : "border-slate-300"
                  }`}
                >
                  {isJoined && <span className="size-2.5 rounded-full bg-blue-700" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-slate-950 [overflow-wrap:anywhere]">
                    <span className="font-mono">{label}</span>
                  </span>
                  <span className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-slate-600">
                    <span>{t.demo.seats(taken, total)}</span>
                    <span
                      className={`tabular-nums ${deadline !== null ? "font-semibold text-amber-700" : "text-emerald-700"}`}
                    >
                      {time}
                    </span>
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    isJoined ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {isJoined ? t.demo.joined : t.demo.join}
                </span>
              </button>
              {active && (
                <button
                  type="button"
                  onClick={() => reset(room.roomId, label)}
                  disabled={resetting === room.roomId}
                  aria-label={t.demo.resetAria(label)}
                  className="shrink-0 rounded-lg px-2.5 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                >
                  {t.demo.reset}
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          role="radio"
          aria-checked={joined === null}
          onClick={() => choose(null)}
          className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm ${
            joined === null ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white hover:bg-slate-50"
          }`}
        >
          <span
            aria-hidden
            className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${
              joined === null ? "border-blue-700" : "border-slate-300"
            }`}
          >
            {joined === null && <span className="size-2.5 rounded-full bg-blue-700" />}
          </span>
          <span className="min-w-0 text-slate-700">{t.demo.solo}</span>
        </button>
      </div>

      {(error || resetError || backend === "memory") && (
        <p className="mt-3 text-xs leading-relaxed text-slate-500" role="status">
          {resetError ? t.demo.resetFailed : error ? t.demo.loadError : t.demo.memoryNote}
        </p>
      )}
    </section>
  );
}
