"use client";

import { useState } from "react";
import type { FareIntent, SeatId, SeatState } from "@/lib/contracts";
import { formatETB } from "@/lib/format";
import { getRoute, routeLabel } from "@/lib/routes";
import {
  computeTotals,
  fareForSeat,
  resetShift,
  restoreSeat,
  settleFare,
  useShift,
  weraj,
} from "@/lib/shift-store";
import { ChangeDrawer } from "./ChangeDrawer";
import { SeatManifest, type SeatAction } from "./SeatManifest";
import { SoundboxBanner } from "./SoundboxBanner";
import {
  fareAnnouncement,
  useFareVoice,
  useSpeechSupport,
  type VoiceLang,
} from "./useFareVoice";

export function WeyalaApp() {
  const shift = useShift();
  const totals = computeTotals(shift);
  const route = getRoute(shift.routeId);

  const [voiceOn, setVoiceOn] = useState(false);
  const [lang, setLang] = useState<VoiceLang>("am-ET");
  const support = useSpeechSupport();
  const testVoice = useFareVoice(shift.lastLanded, voiceOn, lang);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSeat, setDrawerSeat] = useState<SeatId | null>(null);
  const [undo, setUndo] = useState<SeatState | null>(null);

  const fareBySeat = new Map<SeatId, FareIntent>();
  for (const s of shift.seats) {
    const f = fareForSeat(shift, s.seatId);
    if (f && s.status !== "empty") fareBySeat.set(s.seatId, f);
  }
  const occupied = shift.seats.filter((s) => s.status !== "empty").length;

  function onAction(a: SeatAction) {
    if (a.kind === "weraj") {
      weraj(a.seat.seatId);
      setUndo(a.seat);
    } else if (a.kind === "accept_cash") {
      settleFare(a.fare.id, "paid");
    } else {
      setDrawerSeat(a.seatId);
      setDrawerOpen(true);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
            Weyala · ወያላ
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
            <span className="font-mono">{shift.taxiCode}</span>
            <span className="ml-2 text-base font-normal text-slate-500">
              {route ? routeLabel(route) : shift.routeId}
            </span>
          </h1>
          <p className="text-sm text-slate-500">
            {occupied}/14 seats occupied · {totals.pendingFaresCount} awaiting payment
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
            <button
              type="button"
              role="switch"
              aria-checked={voiceOn}
              onClick={() => setVoiceOn(!voiceOn)}
              disabled={support === "none"}
              className={`relative h-6 w-11 rounded-full transition disabled:opacity-40 ${
                voiceOn ? "bg-emerald-600" : "bg-slate-300"
              }`}
            >
              <span className="sr-only">Voice alerts</span>
              <span
                className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${
                  voiceOn ? "left-5.5" : "left-0.5"
                }`}
              />
            </button>
            <span className="text-sm font-medium text-slate-800">Voice alerts</span>
            <select
              aria-label="Voice language"
              value={lang}
              onChange={(e) => setLang(e.target.value as VoiceLang)}
              className="rounded-md border border-slate-200 bg-white px-1.5 py-1 text-xs"
            >
              <option value="am-ET">አማርኛ</option>
              <option value="en-US">English</option>
            </select>
            <button
              type="button"
              disabled={support === "none"}
              onClick={() =>
                testVoice({
                  fareIntentId: "test",
                  seatId: 4,
                  amountETB: 20,
                  paymentMethod: "telebirr",
                  destinationStop: "Megenagna",
                  at: 0,
                })
              }
              className="text-xs font-medium text-emerald-700 disabled:opacity-40"
            >
              Test
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setDrawerSeat(null);
              setDrawerOpen(true);
            }}
            className="relative rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white"
          >
            Cash &amp; change
            {totals.pendingChangeCount + pendingCashCount(shift.fares) > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-amber-500 text-[11px]">
                {totals.pendingChangeCount + pendingCashCount(shift.fares)}
              </span>
            )}
          </button>
        </div>
      </div>

      {support !== "amharic" && voiceOn && lang === "am-ET" && (
        <p className="text-xs text-slate-500">
          No Amharic voice is installed in this browser, so it will read the Amharic text with its
          default voice. Preview: “{fareAnnouncement(
            {
              fareIntentId: "x",
              seatId: 4,
              amountETB: 20,
              paymentMethod: "telebirr",
              destinationStop: "Megenagna",
              at: 0,
            },
            "am-ET",
          )}”
        </p>
      )}
      {support === "none" && (
        <p className="text-xs text-slate-500">
          This browser has no Web Speech support; the visual soundbox still works.
        </p>
      )}

      <SoundboxBanner landed={shift.lastLanded} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,520px)_1fr]">
        <SeatManifest seats={shift.seats} fareBySeat={fareBySeat} onAction={onAction} />

        <div className="space-y-4">
          {undo && (
            <div className="flex items-center justify-between rounded-xl bg-slate-950 px-4 py-3 text-sm text-white">
              <span>
                Weraj · seat {undo.seatId} is free
                {undo.destinationStop ? ` (${undo.destinationStop})` : ""}
              </span>
              <button
                type="button"
                onClick={() => {
                  restoreSeat(undo);
                  setUndo(null);
                }}
                className="font-semibold text-emerald-300"
              >
                Undo
              </button>
            </div>
          )}

          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="mb-2 text-sm font-semibold text-slate-950">How to use</h2>
            <ul className="space-y-1.5 text-sm text-slate-600">
              <li>
                <b className="text-slate-800">Tap a paid seat</b> when the passenger gets off
                (Weraj · ወራጅ) to free it.
              </li>
              <li>
                <b className="text-slate-800">Tap a yellow cash seat</b> to accept the cash; then
                send their change from Cash &amp; change.
              </li>
              <li>
                <b className="text-slate-800">Tap an empty seat</b> to record a walk-in cash fare.
              </li>
            </ul>
          </section>

          <RecentFares fares={shift.fares} />

          <button
            type="button"
            onClick={() => {
              if (window.confirm("Clear all seats and shift totals in this mock?")) {
                resetShift();
                setUndo(null);
              }
            }}
            className="text-xs font-medium text-slate-500 underline-offset-2 hover:underline"
          >
            Reset mock shift
          </button>
        </div>
      </div>

      <ChangeDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        initialSeat={drawerSeat}
      />
    </div>
  );
}

function pendingCashCount(fares: FareIntent[]) {
  return fares.filter((f) => f.paymentMethod === "cash" && f.status === "pending").length;
}

function RecentFares({ fares }: { fares: FareIntent[] }) {
  const recent = fares.slice(-6).reverse();
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="mb-2 text-sm font-semibold text-slate-950">Recent fares</h2>
      {recent.length === 0 ? (
        <p className="text-sm text-slate-500">No fares yet this shift.</p>
      ) : (
        <ul className="divide-y divide-slate-100 text-sm">
          {recent.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 py-1.5">
              <span className="font-mono text-xs text-slate-500">{f.id}</span>
              <span className="flex-1 truncate text-slate-700">
                Seat {f.seatId} → {f.destinationStop}
              </span>
              <span className="tabular-nums text-slate-900">{formatETB(f.amountETB)}</span>
              <span
                className={`w-16 rounded-full px-2 py-0.5 text-center text-[11px] font-medium ${
                  f.status === "paid"
                    ? "bg-emerald-50 text-emerald-700"
                    : f.status === "failed"
                      ? "bg-rose-50 text-rose-700"
                      : "bg-amber-50 text-amber-700"
                }`}
              >
                {f.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
