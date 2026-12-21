"use client";

import { useEffect, useState } from "react";
import { methodLabel } from "@/components/ui";
import { formatETB } from "@/lib/format";
import type { FareLanded } from "@/lib/shift-store";
import { FRESH_MS } from "./useFareVoice";

const VISIBLE_MS = 6000;

/** Visual "soundbox" banner that flashes when a fare lands. */
export function SoundboxBanner({ landed }: { landed: FareLanded | null }) {
  const [visibleId, setVisibleId] = useState<string | null>(null);

  useEffect(() => {
    if (!landed) return;
    const age = Date.now() - landed.at;
    if (age > FRESH_MS) return; // Stale (e.g. restored from storage): don't flash.
    const show = setTimeout(() => setVisibleId(landed.fareIntentId), 0);
    const hide = setTimeout(() => setVisibleId(null), Math.max(0, VISIBLE_MS - age));
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [landed]);

  const visible = landed && visibleId === landed.fareIntentId;

  return (
    <div aria-live="assertive" className="min-h-0">
      {visible && (
        <div
          role="status"
          className="animate-[soundbox_0.5s_ease-out] flex items-center justify-between gap-4 rounded-2xl bg-emerald-600 px-5 py-4 text-white shadow-lg shadow-emerald-600/30"
        >
          <div className="flex items-center gap-4">
            <span className="relative grid size-11 place-items-center rounded-full bg-white/20" aria-hidden>
              <span className="absolute inset-0 animate-ping rounded-full bg-white/30" />
              <SpeakerIcon />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-100">
                Fare landed · ተከፍሏል
              </p>
              <p className="text-2xl font-semibold tabular-nums">{formatETB(landed.amountETB)}</p>
            </div>
          </div>
          <div className="text-right text-sm">
            <p className="font-semibold">Seat {landed.seatId}</p>
            <p className="text-emerald-100">
              {methodLabel(landed.paymentMethod)} → {landed.destinationStop}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setVisibleId(null)}
            aria-label="Dismiss"
            className="ml-2 rounded-full px-2 text-emerald-100 hover:text-white"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}
