"use client";

import { useState } from "react";
import { formatCountdown } from "@/lib/format";
import { DEMO_TTL_MS } from "@/lib/demo-rooms";
import { resetDemoRoom, useDemoRoom } from "@/lib/shift-store";
import { useT } from "@/lib/useI18n";
import { useNow } from "@/lib/useNow";
import { DemoTaxiPicker } from "./DemoTaxiPicker";

/**
 * One-line strip on /passenger and /redat: which demo taxi this phone is in,
 * a countdown badge and "Change taxi" (opens the picker in a sheet). The
 * Redat variant adds the presenter's Reset.
 */
export function DemoRoomBar({ tone = "light", showReset = false }: { tone?: "light" | "app"; showReset?: boolean }) {
  const t = useT();
  const room = useDemoRoom();
  const now = useNow();
  const [open, setOpen] = useState(false);
  const [resetError, setResetError] = useState(false);

  const label = room ? t.demo.taxi(room.taxiCode, room.number) : t.demo.soloActive;
  const remaining = room?.deadline != null && now ? room.deadline - now : null;
  const time = room
    ? room.deadline === null
      ? t.demo.available(formatCountdown(DEMO_TTL_MS))
      : t.demo.left(remaining === null ? "--:--" : formatCountdown(remaining))
    : null;

  const status = !room
    ? null
    : room.status === "offline"
      ? t.demo.offline
      : room.status === "error"
        ? t.demo.syncError
        : room.status === "connecting"
          ? t.demo.connecting
          : room.deadline === null && room.resets > 0
            ? t.demo.wasReset
            : null;

  async function reset() {
    if (!room || !window.confirm(t.demo.resetConfirm(label))) return;
    setResetError(!(await resetDemoRoom(room.roomId)));
  }

  const app = tone === "app";
  return (
    <>
      <div
        className={`flex flex-wrap items-center gap-x-2 gap-y-1 px-4 py-2 text-xs ${
          app ? "border-t border-white/10 bg-blue-900 text-blue-50" : "rounded-xl border border-slate-200 bg-white text-slate-700"
        }`}
      >
        <span className="flex min-w-0 items-center gap-1.5 font-semibold">
          <span
            aria-hidden
            className={`size-2 shrink-0 rounded-full ${
              !room ? "bg-slate-400" : room.status === "live" ? "bg-emerald-400" : "bg-amber-400"
            }`}
          />
          <span className="font-mono [overflow-wrap:anywhere]">{label}</span>
        </span>
        {time && (
          <span
            role="timer"
            aria-label={remaining !== null ? t.demo.leftAria(formatCountdown(remaining)) : time}
            className={`rounded-full px-2 py-0.5 font-semibold tabular-nums ${
              room?.deadline != null
                ? app
                  ? "bg-amber-300/20 text-amber-100"
                  : "bg-amber-100 text-amber-800"
                : app
                  ? "bg-white/10"
                  : "bg-emerald-50 text-emerald-800"
            }`}
          >
            {time}
          </span>
        )}
        <span className="ml-auto flex shrink-0 items-center gap-1">
          {showReset && room && (
            <button
              type="button"
              onClick={reset}
              className={`rounded-lg px-2 py-1 font-medium ${app ? "hover:bg-white/10" : "text-slate-500 hover:bg-rose-50 hover:text-rose-700"}`}
            >
              {t.demo.reset}
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            className={`rounded-lg px-2 py-1 font-semibold ${app ? "bg-white/10 hover:bg-white/20" : "text-blue-700 hover:bg-blue-50"}`}
          >
            {room ? t.demo.change : t.demo.title}
          </button>
        </span>
        {(status || resetError || (room && room.unsent > 0 && room.status !== "live")) && (
          <p role="status" className={`basis-full ${app ? "text-blue-100" : "text-slate-500"}`}>
            {resetError ? t.demo.resetFailed : status}
            {room && room.unsent > 0 && room.status !== "live" ? ` · ${t.demo.unsent(room.unsent)}` : ""}
          </p>
        )}
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.demo.title}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-3 sm:items-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-md">
            <DemoTaxiPicker onChosen={() => setOpen(false)} />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-2 w-full rounded-xl bg-white py-2.5 text-sm font-semibold text-slate-700 shadow"
            >
              {t.common.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
