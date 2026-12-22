"use client";

import { useRef, useState } from "react";
import type { BonusSeatId, FareIntent, SeatId, SeatState } from "@/lib/contracts";
import { BASE_SEAT_IDS, getRoute } from "@/lib/routes";
import {
  computeTotals,
  fareForSeat,
  resetShift,
  hideBonusSeat,
  restoreSeat,
  revealBonusSeat,
  settleFare,
  useShift,
  weraj,
} from "@/lib/shift-store";
import { useLang, useT } from "@/lib/useI18n";
import { ScrollHint } from "@/components/ScrollHint";
import { DemoRoomBar } from "@/components/demo/DemoRoomBar";
import { ChangeDrawer } from "./ChangeDrawer";
import { SeatManifest, type SeatAction } from "./SeatManifest";
import { SoundboxBanner } from "./SoundboxBanner";
import {
  fareAnnouncement,
  useFareVoice,
  useSpeechSupport,
  VOICE_FOR,
  type VoiceLang,
} from "./useFareVoice";

const SAMPLE_FARE = {
  fareIntentId: "sample",
  seatId: 4,
  amountETB: 20,
  paymentMethod: "telebirr",
  destinationStop: "Megenagna",
  at: 0,
} as const;

/** Redat (ረዳት) crew view: manifest, alerts, drop-offs and cash change. */
export function RedatApp() {
  const shift = useShift();
  const t = useT();
  const lang = useLang();
  const totals = computeTotals(shift);
  const route = getRoute(shift.routeId);

  const [voiceOn, setVoiceOn] = useState(false);
  // Voice follows the UI language unless the Redat picks one explicitly.
  const [voiceOverride, setVoiceOverride] = useState<VoiceLang | null>(null);
  const voiceLang = voiceOverride ?? VOICE_FOR[lang];
  const support = useSpeechSupport();
  const testVoice = useFareVoice(shift.lastLanded, voiceOn, voiceLang);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSeat, setDrawerSeat] = useState<SeatId | null>(null);
  const [undo, setUndo] = useState<SeatState | null>(null);
  // Bonus seat that couldn't be hidden because it's in use (brief notice).
  const [blockedBonus, setBlockedBonus] = useState<BonusSeatId | null>(null);
  const blockedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fareBySeat = new Map<SeatId, FareIntent>();
  for (const s of shift.seats) {
    const f = fareForSeat(shift, s.seatId);
    if (f && s.status !== "empty") fareBySeat.set(s.seatId, f);
  }
  const occupied = shift.seats.filter((s) => s.status !== "empty").length;
  const pendingCash = shift.fares.filter(
    (f) => f.paymentMethod === "cash" && f.status === "pending",
  ).length;
  const badge = totals.pendingChangeCount + pendingCash + totals.pendingAdjustmentsCount;

  function onAction(a: SeatAction) {
    if (a.kind === "weraj") {
      weraj(a.seat.seatId);
      setUndo(a.seat);
    } else if (a.kind === "accept_cash") {
      settleFare(a.fare.id, "paid");
    } else if (a.kind === "review") {
      setDrawerSeat(null);
      setDrawerOpen(true);
    } else if (a.kind === "reveal_bonus") {
      revealBonusSeat(a.seatId);
    } else if (a.kind === "hide_bonus") {
      if (!hideBonusSeat(a.seatId)) {
        setBlockedBonus(a.seatId);
        if (blockedTimer.current) clearTimeout(blockedTimer.current);
        blockedTimer.current = setTimeout(() => setBlockedBonus(null), 4500);
      }
    } else {
      setDrawerSeat(a.seatId);
      setDrawerOpen(true);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-3 py-6 sm:px-4">
      <DemoRoomBar showReset />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">
            {t.common.redat}
          </p>
          <h1 className="flex flex-wrap items-baseline gap-x-2 text-2xl font-semibold tracking-tight text-slate-950">
            <span className="font-mono">{shift.taxiCode}</span>
            <span className="text-base font-normal text-slate-500">
              {route ? route.stops.map(t.common.stop).join(" → ") : shift.routeId}
            </span>
          </h1>
          <p className="text-sm text-slate-500">
            {t.redat.occupied(occupied, BASE_SEAT_IDS.length + shift.bonusVisible.length, totals.pendingFaresCount)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
            <button
              type="button"
              role="switch"
              aria-checked={voiceOn}
              aria-label={t.redat.voiceAlerts}
              onClick={() => setVoiceOn(!voiceOn)}
              disabled={support === "none"}
              className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-40 ${
                voiceOn ? "bg-blue-700" : "bg-slate-300"
              }`}
            >
              <span
                className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${
                  voiceOn ? "left-5.5" : "left-0.5"
                }`}
              />
            </button>
            <span className="text-sm font-medium text-slate-800">{t.redat.voiceAlerts}</span>
            <select
              aria-label={t.redat.voiceLang}
              value={voiceLang}
              onChange={(e) => setVoiceOverride(e.target.value as VoiceLang)}
              className="rounded-md border border-slate-200 bg-white px-1.5 py-1 text-xs"
            >
              <option value="am-ET">{t.redat.amharic}</option>
              <option value="en-US">{t.redat.english}</option>
            </select>
            <button
              type="button"
              disabled={support === "none"}
              onClick={() => testVoice(SAMPLE_FARE)}
              className="text-xs font-medium text-blue-700 disabled:opacity-40"
            >
              {t.redat.test}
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
            {t.redat.cashChange}
            {badge > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-amber-500 text-[11px]">
                {badge}
              </span>
            )}
          </button>
        </div>
      </div>

      {support !== "amharic" && support !== "none" && voiceOn && voiceLang === "am-ET" && (
        <p className="text-xs text-slate-500">
          {t.redat.noAmharicVoice} “{fareAnnouncement(SAMPLE_FARE, "am-ET")}”
        </p>
      )}
      {support === "none" && <p className="text-xs text-slate-500">{t.redat.noSpeech}</p>}

      <SoundboxBanner landed={shift.lastLanded} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,560px)_1fr]">
        <SeatManifest
          taxiCode={shift.taxiCode}
          seats={shift.seats}
          bonusVisible={shift.bonusVisible}
          fareBySeat={fareBySeat}
          onAction={onAction}
        />

        <div className="space-y-4">
          {undo && (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-950 px-4 py-3 text-sm text-white">
              <span className="min-w-0">
                {t.redat.dropped(undo.seatId, undo.destinationStop ? t.common.stop(undo.destinationStop) : null)}
              </span>
              <button
                type="button"
                onClick={() => {
                  restoreSeat(undo);
                  setUndo(null);
                }}
                className="shrink-0 font-semibold text-sky-300"
              >
                {t.redat.undo}
              </button>
            </div>
          )}

          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="mb-2 text-sm font-semibold text-slate-950">{t.redat.howTitle}</h2>
            <ul className="list-disc space-y-1.5 pl-4 text-sm text-slate-600">
              {t.redat.how.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>

          <RecentFares fares={shift.fares} />

          <button
            type="button"
            onClick={() => {
              if (window.confirm(t.redat.resetConfirm)) {
                resetShift();
                setUndo(null);
              }
            }}
            className="text-xs font-medium text-slate-500 underline-offset-2 hover:underline"
          >
            {t.redat.reset}
          </button>
        </div>
      </div>

      <ChangeDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} initialSeat={drawerSeat} />
      {blockedBonus && (
        <div className="pointer-events-none fixed inset-x-0 bottom-20 z-30 flex justify-center px-4 sm:bottom-28">
          <p
            role="alert"
            className="max-w-md rounded-xl bg-slate-950 px-4 py-2.5 text-center text-sm font-medium text-white shadow-lg"
          >
            {t.bonus.blocked(t.common.seatLabel(blockedBonus))}
          </p>
        </div>
      )}
      {!drawerOpen && !blockedBonus && <ScrollHint target="window" placement="page" />}
    </div>
  );
}

function RecentFares({ fares }: { fares: FareIntent[] }) {
  const t = useT();
  const recent = fares.slice(-6).reverse();
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="mb-2 text-sm font-semibold text-slate-950">{t.redat.recentTitle}</h2>
      {recent.length === 0 ? (
        <p className="text-sm text-slate-500">{t.redat.noFares}</p>
      ) : (
        <ul className="divide-y divide-slate-100 text-sm">
          {recent.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-2 py-1.5">
              <span className="hidden font-mono text-xs text-slate-500 sm:inline">{f.id}</span>
              <span className="min-w-0 flex-1 truncate text-slate-700">
                {t.common.seat(f.seatId)} → {t.common.stop(f.destinationStop)}
              </span>
              <span className="whitespace-nowrap tabular-nums text-slate-900">{t.common.money(f.amountETB)}</span>
              <span
                className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-center text-[11px] font-medium ${
                  f.status === "paid"
                    ? "bg-emerald-50 text-emerald-700"
                    : f.status === "failed"
                      ? "bg-rose-50 text-rose-700"
                      : "bg-amber-50 text-amber-700"
                }`}
              >
                {t.fareStatus[f.status]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
