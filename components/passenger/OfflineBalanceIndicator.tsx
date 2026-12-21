"use client";

import { adjustOfflineBalance, setPassengerOnline } from "@/lib/shift-store";
import { useT } from "@/lib/useI18n";

/** Simulated stored-value balance usable when the phone has no signal. */
export function OfflineBalanceIndicator({
  online,
  balanceETB,
  queuedCount,
}: {
  online: boolean;
  balanceETB: number;
  queuedCount: number;
}) {
  const t = useT();
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
        online ? "border-slate-200 bg-white" : "border-amber-300 bg-amber-50"
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`size-2.5 shrink-0 rounded-full ${online ? "bg-emerald-500" : "animate-pulse bg-amber-500"}`}
          aria-hidden
        />
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">
            {online ? t.offline.online : t.offline.offline}
          </p>
          <p className="text-lg font-semibold tabular-nums text-slate-950">
            {t.common.money(balanceETB)}
            <span className="ml-1.5 text-xs font-normal text-slate-500">{t.offline.balance}</span>
          </p>
          {queuedCount > 0 && <p className="text-xs text-amber-800">{t.offline.queued(queuedCount)}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => adjustOfflineBalance(100)}
          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700"
        >
          {t.offline.topUp}
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={!online}
          onClick={() => setPassengerOnline(!online)}
          className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
            online ? "bg-slate-100 text-slate-700" : "bg-amber-500 text-white"
          }`}
        >
          {online ? t.offline.simulate : t.offline.reconnect}
        </button>
      </div>
    </div>
  );
}
