"use client";

import { MockNotice } from "@/components/MockNotice";
import { methodLabel } from "@/components/ui";
import type { CashChangeRecord, FareIntent } from "@/lib/contracts";
import { formatETB, formatTime } from "@/lib/format";
import { Panel } from "./SlideShell";

/** Live receipt for one booking (one FareIntent per seat). */
export function ReceiptPanel({
  fares,
  change,
  queuedIds,
}: {
  fares: FareIntent[];
  change: CashChangeRecord | undefined;
  queuedIds: string[];
}) {
  if (fares.length === 0) return null;
  const first = fares[0];
  const total = fares.reduce((a, f) => a + f.amountETB, 0);
  const status = overall(fares, queuedIds);

  return (
    <div className="space-y-3">
      <Panel className="overflow-hidden p-0">
        <div className={`px-5 py-6 text-center ${status.bg}`}>
          <div className={`mx-auto mb-3 grid size-14 place-items-center rounded-full text-2xl ${status.badge}`} aria-hidden>
            {status.icon}
          </div>
          <p className="text-sm font-medium text-slate-600">{status.title}</p>
          <p className="mt-1 text-4xl font-semibold tabular-nums text-slate-950">{formatETB(total)}</p>
          <p className="mt-1 text-sm text-slate-600">{status.detail}</p>
        </div>
        <dl className="divide-y divide-slate-100 px-5 text-sm">
          <Item label="Taxi" value={first.taxiCode} mono />
          <Item label="Trip" value={`${first.originStop} → ${first.destinationStop}`} />
          <Item label="Method" value={methodLabel(first.paymentMethod)} />
          <Item label="Time" value={formatTime(first.createdAt)} />
        </dl>
        <ul className="border-t border-slate-100 px-5 py-2 text-sm">
          {fares.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 py-1">
              <span className="text-slate-700">Seat {f.seatId}</span>
              <span className="font-mono text-[11px] text-slate-400">{f.id}</span>
              <span className="tabular-nums text-slate-900">{formatETB(f.amountETB)}</span>
              <StatusPill status={queuedIds.includes(f.id) ? "queued" : f.status} />
            </li>
          ))}
        </ul>
        {change && (
          <dl className="divide-y divide-slate-100 border-t border-slate-100 px-5 text-sm">
            <Item label="Cash given" value={formatETB(change.cashReceivedETB + (total - change.fareAmountETB))} />
            <Item label="Change" value={`${formatETB(change.changeDueETB)} → ${change.recipientPhone}`} />
            <Item
              label="Change status"
              value={change.status === "sent" ? "Marked sent (simulated)" : "Pending, sent after cash is accepted"}
            />
          </dl>
        )}
      </Panel>
      <MockNotice />
    </div>
  );
}

function overall(fares: FareIntent[], queuedIds: string[]) {
  if (fares.every((f) => f.status === "paid"))
    return { title: "Paid (simulated)", detail: "Show this to the Weyala if asked.", icon: "✓", bg: "bg-blue-50", badge: "bg-blue-700 text-white" };
  if (fares.every((f) => f.status === "failed"))
    return { title: "Payment failed", detail: "Your seats were released. Try again.", icon: "!", bg: "bg-rose-50", badge: "bg-rose-600 text-white" };
  if (fares.some((f) => queuedIds.includes(f.id)))
    return { title: "Paid offline, waiting to sync", detail: "Confirms when you reconnect.", icon: "⟳", bg: "bg-amber-50", badge: "bg-amber-500 text-white" };
  if (fares[0].paymentMethod === "cash")
    return { title: "Hand cash to the Weyala", detail: "Waiting for the Weyala to accept…", icon: "…", bg: "bg-amber-50", badge: "bg-amber-500 text-white" };
  return {
    title: "Processing",
    detail: `Waiting for ${methodLabel(fares[0].paymentMethod)} confirmation…`,
    icon: "…",
    bg: "bg-slate-50",
    badge: "animate-pulse bg-slate-400 text-white",
  };
}

function StatusPill({ status }: { status: FareIntent["status"] | "queued" }) {
  const cls =
    status === "paid"
      ? "bg-blue-50 text-blue-800"
      : status === "failed"
        ? "bg-rose-50 text-rose-700"
        : "bg-amber-50 text-amber-800";
  return <span className={`w-16 rounded-full px-2 py-0.5 text-center text-[11px] font-medium ${cls}`}>{status}</span>;
}

function Item({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-slate-500">{label}</dt>
      <dd className={`text-right text-slate-900 ${mono ? "font-mono text-xs" : ""}`}>{value}</dd>
    </div>
  );
}
