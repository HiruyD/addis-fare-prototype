"use client";

import { usePathname } from "next/navigation";
import { computeTotals, useShift } from "@/lib/shift-store";
import { useT } from "@/lib/useI18n";

/** Live shift totals: digital vs cash fares and pending (simulated) change. */
export function ShiftSummaryBar() {
  const shift = useShift();
  const t = useT();
  const pathname = usePathname();
  // The passenger flow is a full-screen phone UI; shift totals are a crew view.
  if (pathname === "/passenger") return null;

  const tot = computeTotals(shift);
  const items = [
    {
      label: t.summary.digital,
      value: t.common.money(tot.digitalETB),
      detail: t.summary.paid(tot.digitalCount),
      tone: "text-emerald-300",
    },
    {
      label: t.summary.cash,
      value: t.common.money(tot.cashETB),
      detail: t.summary.paid(tot.cashCount),
      tone: "text-sky-300",
    },
    {
      label: t.summary.changeDue,
      value: t.common.money(tot.pendingChangeETB),
      detail: t.summary.toSend(tot.pendingChangeCount),
      tone: tot.pendingChangeETB > 0 ? "text-amber-300" : "text-slate-400",
    },
    {
      // Logged separately from gross fares above.
      label: t.summary.refunds,
      value: t.common.money(tot.refundsETB),
      detail: t.summary.refundSplit(t.common.money(tot.refundCashETB), t.common.money(tot.refundDigitalETB)),
      tone: tot.refundsETB > 0 ? "text-rose-300" : "text-slate-400",
    },
    {
      label: t.summary.pending,
      value: String(tot.pendingFaresCount + tot.pendingAdjustmentsCount),
      detail: t.summary.pendingFares,
      tone: tot.pendingFaresCount + tot.pendingAdjustmentsCount > 0 ? "text-amber-300" : "text-slate-400",
    },
  ];

  return (
    <section
      aria-label={t.summary.aria}
      aria-live="polite"
      className="border-t border-slate-200 bg-slate-950 text-white"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-5 gap-1 px-2 py-2 sm:grid-cols-6 sm:gap-2 sm:px-4 sm:py-3">
        <div className="hidden flex-col justify-center sm:flex">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            {t.summary.shift(shift.taxiCode)}
          </p>
          <p className="text-lg font-semibold tabular-nums">
            {t.common.money(tot.digitalETB + tot.cashETB)}
          </p>
        </div>
        {items.map((it) => (
          <div key={it.label} className="min-w-0 rounded-lg bg-white/5 px-1.5 py-1.5 sm:px-3 sm:py-2">
            <p className="text-[10px] uppercase leading-tight tracking-wide text-slate-400 sm:text-[11px]">
              {it.label}
            </p>
            <p className={`text-xs font-semibold tabular-nums [overflow-wrap:anywhere] sm:text-base ${it.tone}`}>
              {it.value}
            </p>
            <p className="hidden text-[11px] text-slate-400 sm:block">{it.detail}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
