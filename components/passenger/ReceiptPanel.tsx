"use client";

import { useState } from "react";
import { MockNotice } from "@/components/MockNotice";
import { canAdjust, currentDestination } from "@/lib/adjustments";
import type { CashChangeRecord, FareAdjustment, FareIntent } from "@/lib/contracts";
import { formatTime } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import { fareForSeat, useShift } from "@/lib/shift-store";
import { useT } from "@/lib/useI18n";
import { Panel } from "./SlideShell";
import { TripChangePanel } from "./TripChangePanel";

/**
 * Live receipt / active ticket for one booking (one FareIntent per seat).
 * Each riding seat can extend its trip or get off early.
 */
export function ReceiptPanel({
  fares,
  change,
  queuedIds,
  notice,
}: {
  fares: FareIntent[];
  change: CashChangeRecord | undefined;
  queuedIds: string[];
  /** Shown above the receipt, e.g. when a shared-taxi booking was refused. */
  notice?: string | null;
}) {
  const t = useT();
  const shift = useShift();
  const [editing, setEditing] = useState<{ fareId: string; mode: "extend" | "early" } | null>(null);
  const noticeEl = notice ? (
    <p role="alert" className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      {notice}
    </p>
  ) : null;
  if (fares.length === 0) return noticeEl;
  const first = fares[0];
  const total = fares.reduce((a, f) => a + f.amountETB, 0);
  const status = overall(t, fares, queuedIds);

  return (
    <div className="space-y-3">
      <Panel className="overflow-hidden p-0">
        <div className={`px-5 py-6 text-center ${status.bg}`}>
          <div className={`mx-auto mb-3 grid size-14 place-items-center rounded-full text-2xl ${status.badge}`} aria-hidden>
            {status.icon}
          </div>
          <p className="text-sm font-medium text-slate-600">{status.title}</p>
          <p className="mt-1 text-4xl font-semibold tabular-nums text-slate-950">{t.common.money(total)}</p>
          <p className="mt-1 text-sm text-slate-600">{status.detail}</p>
        </div>
        <dl className="divide-y divide-slate-100 px-5 text-sm">
          <Item label={t.receipt.taxi} value={first.taxiCode} mono />
          <Item
            label={t.receipt.trip}
            value={t.common.trip(t.common.stop(first.originStop), t.common.stop(first.destinationStop))}
          />
          <Item label={t.receipt.method} value={t.method[first.paymentMethod].label} />
          <Item label={t.receipt.time} value={formatTime(first.createdAt)} />
        </dl>
        <ul className="divide-y divide-slate-100 border-t border-slate-100 px-5 py-1 text-sm">
          {fares.map((f) => {
            // Still riding: the seat is occupied by this very fare.
            const seat = shift.seats.find((x) => x.seatId === f.seatId);
            const riding = seat?.status !== "empty" && fareForSeat(shift, f.seatId)?.id === f.id;
            const open = editing?.fareId === f.id;
            return (
              <li key={f.id} className="space-y-1.5 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="whitespace-nowrap text-slate-700">{t.common.seat(f.seatId)}</span>
                  <span className="truncate font-mono text-[11px] text-slate-400">{f.id}</span>
                  <span className="whitespace-nowrap tabular-nums text-slate-900">{t.common.money(f.amountETB)}</span>
                  <StatusPill label={t.fareStatus[queuedIds.includes(f.id) ? "queued" : f.status]} status={f.status} />
                </div>
                {f.adjustments.map((a) => (
                  <AdjustmentLine key={a.id} a={a} />
                ))}
                {riding && canAdjust(f) && !open && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="mr-auto text-xs text-slate-500">
                      {t.trip.going(t.common.stop(currentDestination(f)))}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditing({ fareId: f.id, mode: "extend" })}
                      className="rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-800"
                    >
                      {t.trip.extend}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing({ fareId: f.id, mode: "early" })}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      {t.trip.getOff}
                    </button>
                  </div>
                )}
                {riding && open && (
                  <TripChangePanel
                    fare={f}
                    mode={editing.mode}
                    online={shift.passengerOnline}
                    onClose={() => setEditing(null)}
                  />
                )}
              </li>
            );
          })}
        </ul>
        {change && (
          <dl className="divide-y divide-slate-100 border-t border-slate-100 px-5 text-sm">
            <Item
              label={t.receipt.cashGiven}
              value={t.common.money(change.cashReceivedETB + (total - change.fareAmountETB))}
            />
            <Item
              label={t.receipt.change}
              value={`${t.common.money(change.changeDueETB)} → ${change.recipientPhone}`}
            />
            <Item
              label={t.receipt.changeStatus}
              value={change.status === "sent" ? t.receipt.changeSent : t.receipt.changePending}
            />
          </dl>
        )}
      </Panel>
      <MockNotice />
    </div>
  );
}

function overall(t: Dict, fares: FareIntent[], queuedIds: string[]) {
  if (fares.every((f) => f.status === "paid"))
    return { title: t.receipt.paidTitle, detail: t.receipt.paidDetail, icon: "✓", bg: "bg-blue-50", badge: "bg-blue-700 text-white" };
  if (fares.every((f) => f.status === "failed"))
    return { title: t.receipt.failedTitle, detail: t.receipt.failedDetail, icon: "!", bg: "bg-rose-50", badge: "bg-rose-600 text-white" };
  if (fares.some((f) => queuedIds.includes(f.id)))
    return { title: t.receipt.offlineTitle, detail: t.receipt.offlineDetail, icon: "⟳", bg: "bg-amber-50", badge: "bg-amber-500 text-white" };
  if (fares[0].paymentMethod === "cash")
    return { title: t.receipt.cashTitle, detail: t.receipt.cashDetail, icon: "…", bg: "bg-amber-50", badge: "bg-amber-500 text-white" };
  return {
    title: t.receipt.processingTitle,
    detail: t.receipt.processingDetail(t.method[fares[0].paymentMethod].label),
    icon: "…",
    bg: "bg-slate-50",
    badge: "animate-pulse bg-slate-400 text-white",
  };
}

function AdjustmentLine({ a }: { a: FareAdjustment }) {
  const t = useT();
  const from = t.common.stop(a.fromStopId);
  const to = t.common.stop(a.toStopId);
  const text =
    a.type === "extension"
      ? t.trip.extended(from, to, t.common.money(a.amountDeltaETB))
      : a.amountDeltaETB === 0
        ? t.trip.gotOffNoRefund(to)
        : t.trip.gotOff(to, t.common.money(-a.amountDeltaETB));
  return (
    <p className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-700">
      <span className="min-w-0">{text}</span>
      <span
        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
          a.status === "settled" ? "bg-blue-50 text-blue-800" : "bg-amber-50 text-amber-800"
        }`}
      >
        {a.status === "settled" ? t.trip.status.settled : t.trip.waitingRedat}
      </span>
    </p>
  );
}

function StatusPill({ label, status }: { label: string; status: FareIntent["status"] }) {
  const cls =
    status === "paid"
      ? "bg-blue-50 text-blue-800"
      : status === "failed"
        ? "bg-rose-50 text-rose-700"
        : "bg-amber-50 text-amber-800";
  return (
    <span className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-center text-[11px] font-medium ${cls}`}>
      {label}
    </span>
  );
}

function Item({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className={`min-w-0 text-right text-slate-900 ${mono ? "font-mono text-xs" : ""}`}>{value}</dd>
    </div>
  );
}
