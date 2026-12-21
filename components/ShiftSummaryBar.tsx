"use client";

import { usePathname } from "next/navigation";
import { formatETB } from "@/lib/format";
import { computeTotals, useShift } from "@/lib/shift-store";

/** Live shift totals: digital vs cash fares and pending (simulated) change. */
export function ShiftSummaryBar() {
  const shift = useShift();
  const pathname = usePathname();
  // The passenger flow is a full-screen phone UI; shift totals are a crew view.
  if (pathname === "/passenger") return null;
  const t = computeTotals(shift);
  const items = [
    {
      label: "Digital",
      value: formatETB(t.digitalETB),
      detail: `${t.digitalCount} paid`,
      tone: "text-emerald-300",
    },
    {
      label: "Cash",
      value: formatETB(t.cashETB),
      detail: `${t.cashCount} paid`,
      tone: "text-sky-300",
    },
    {
      label: "Change due",
      value: formatETB(t.pendingChangeETB),
      detail: `${t.pendingChangeCount} to send`,
      tone: t.pendingChangeETB > 0 ? "text-amber-300" : "text-slate-400",
    },
    {
      label: "Pending",
      value: String(t.pendingFaresCount),
      detail: "pending fares",
      tone: t.pendingFaresCount > 0 ? "text-amber-300" : "text-slate-400",
    },
  ];

  return (
    <section
      aria-label="Shift summary"
      aria-live="polite"
      className="border-t border-slate-200 bg-slate-950 text-white"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-4 gap-1.5 px-3 py-2 sm:grid-cols-5 sm:gap-2 sm:px-4 sm:py-3">
        <div className="hidden flex-col justify-center sm:flex">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            Shift · {shift.taxiCode}
          </p>
          <p className="text-lg font-semibold tabular-nums">
            {formatETB(t.digitalETB + t.cashETB)}
          </p>
        </div>
        {items.map((it) => (
          <div key={it.label} className="min-w-0 rounded-lg bg-white/5 px-2 py-1.5 sm:px-3 sm:py-2">
            <p className="truncate text-[10px] uppercase tracking-wide text-slate-400 sm:text-[11px]">{it.label}</p>
            <p className={`truncate text-sm font-semibold tabular-nums sm:text-base ${it.tone}`}>
              {it.value}
            </p>
            <p className="hidden text-[11px] text-slate-400 sm:block">{it.detail}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
