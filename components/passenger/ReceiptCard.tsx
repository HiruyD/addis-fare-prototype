"use client";

import { MockNotice } from "@/components/MockNotice";
import { methodLabel } from "@/components/ui";
import type { CashChangeRecord, FareIntent } from "@/lib/contracts";
import { formatETB, formatTime } from "@/lib/format";

/** Simulated receipt that follows the FareIntent / CashChangeRecord status live. */
export function ReceiptCard({
  fare,
  change,
  queuedOffline,
  onDone,
}: {
  fare: FareIntent;
  change: CashChangeRecord | undefined;
  queuedOffline: boolean;
  onDone: () => void;
}) {
  const status = receiptStatus(fare, queuedOffline);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className={`px-5 py-6 text-center ${status.bg}`}>
        <div
          className={`mx-auto mb-3 grid size-14 place-items-center rounded-full text-2xl ${status.badge}`}
          aria-hidden
        >
          {status.icon}
        </div>
        <p className="text-sm font-medium text-slate-600">{status.title}</p>
        <p className="mt-1 text-4xl font-semibold tabular-nums text-slate-950">
          {formatETB(fare.amountETB)}
        </p>
        <p className="mt-1 text-sm text-slate-600">{status.detail}</p>
      </div>

      <dl className="divide-y divide-slate-100 px-5 text-sm">
        <Item label="Taxi" value={fare.taxiCode} mono />
        <Item label="Trip" value={`${fare.originStop} → ${fare.destinationStop}`} />
        <Item label="Seat" value={String(fare.seatId)} />
        <Item label="Method" value={methodLabel(fare.paymentMethod)} />
        <Item label="Time" value={formatTime(fare.createdAt)} />
        <Item label="Reference" value={fare.id} mono />
        {change && (
          <>
            <Item label="Cash given" value={formatETB(change.cashReceivedETB)} />
            <Item
              label="Change"
              value={`${formatETB(change.changeDueETB)} → ${change.recipientPhone}`}
            />
            <Item
              label="Change status"
              value={
                change.status === "sent"
                  ? `Marked sent (simulated) via ${change.payoutMethod === "telebirr" ? "Telebirr" : "wallet"}`
                  : "Pending — Weyala sends after accepting cash"
              }
            />
          </>
        )}
      </dl>

      <div className="space-y-3 p-5 pt-3">
        <MockNotice />
        <button
          type="button"
          onClick={onDone}
          className="w-full rounded-xl bg-slate-950 py-3 text-sm font-semibold text-white"
        >
          {fare.status === "pending" ? "Back (keep waiting in background)" : "New fare"}
        </button>
      </div>
    </section>
  );
}

function receiptStatus(fare: FareIntent, queuedOffline: boolean) {
  if (fare.status === "paid")
    return {
      title: "Paid (simulated)",
      detail: "Show this to the Weyala if asked.",
      icon: "✓",
      bg: "bg-emerald-50",
      badge: "bg-emerald-600 text-white",
    };
  if (fare.status === "failed")
    return {
      title: "Payment failed",
      detail: "Your seat was released. Try another method.",
      icon: "!",
      bg: "bg-rose-50",
      badge: "bg-rose-600 text-white",
    };
  if (queuedOffline)
    return {
      title: "Paid offline — waiting to sync",
      detail: "Deducted from offline balance. Confirms when you reconnect.",
      icon: "⟳",
      bg: "bg-amber-50",
      badge: "bg-amber-500 text-white",
    };
  if (fare.paymentMethod === "cash")
    return {
      title: "Hand cash to the Weyala",
      detail: "Waiting for the Weyala to accept your cash…",
      icon: "…",
      bg: "bg-amber-50",
      badge: "bg-amber-500 text-white",
    };
  return {
    title: "Processing",
    detail: `Waiting for ${methodLabel(fare.paymentMethod)} confirmation…`,
    icon: "…",
    bg: "bg-slate-50",
    badge: "animate-pulse bg-slate-400 text-white",
  };
}

function Item({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-slate-500">{label}</dt>
      <dd className={`text-right text-slate-900 ${mono ? "font-mono text-xs" : ""}`}>{value}</dd>
    </div>
  );
}
