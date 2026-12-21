"use client";

import { MockNotice } from "@/components/MockNotice";
import type { CashChangeRecord, FareIntent } from "@/lib/contracts";
import { formatTime } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import { useT } from "@/lib/useI18n";
import type { TariffQuote } from "@/lib/tariff";
import { Panel } from "./SlideShell";

/** Live receipt for one booking (one FareIntent per seat). */
export function ReceiptPanel({
  fares,
  quote,
  change,
  queuedIds,
}: {
  fares: FareIntent[];
  quote: TariffQuote | null;
  change: CashChangeRecord | undefined;
  queuedIds: string[];
}) {
  const t = useT();
  if (fares.length === 0) return null;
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
          {quote?.status === "quoted" && <Item label={t.route.baseTariff} value={t.route.quoteSource(quote.distanceKm)} />}
          <Item label={t.receipt.time} value={formatTime(first.createdAt)} />
        </dl>
        <ul className="border-t border-slate-100 px-5 py-2 text-sm">
          {fares.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-2 py-1">
              <span className="whitespace-nowrap text-slate-700">{t.common.seat(f.seatId)}</span>
              <span className="truncate font-mono text-[11px] text-slate-400">{f.id}</span>
              <span className="whitespace-nowrap tabular-nums text-slate-900">{t.common.money(f.amountETB)}</span>
              <StatusPill label={t.fareStatus[queuedIds.includes(f.id) ? "queued" : f.status]} status={f.status} />
            </li>
          ))}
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
