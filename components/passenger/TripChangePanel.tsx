"use client";

import { useState } from "react";
import { PAYMENT_METHOD_IDS } from "@/components/ui";
import { earlyDropOptions, extensionOptions, type StopOption } from "@/lib/adjustments";
import type { FareIntent, PaymentMethod } from "@/lib/contracts";
import { addAdjustment } from "@/lib/shift-store";
import { useT } from "@/lib/useI18n";

const DIGITAL_CONFIRM_MS = 1400;

/**
 * Passenger sheet to extend a trip or get off early. Shows stop names only;
 * prices come from the internal stop-pair tariff via lib/adjustments.
 */
export function TripChangePanel({
  fare,
  mode,
  online,
  onClose,
}: {
  fare: FareIntent;
  mode: "extend" | "early";
  online: boolean;
  onClose: () => void;
}) {
  const t = useT();
  const options: StopOption[] = mode === "extend" ? extensionOptions(fare) : earlyDropOptions(fare);
  const [stop, setStop] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethod>(fare.paymentMethod);
  const [refundTo, setRefundTo] = useState<PaymentMethod>(fare.paymentMethod);
  const [processing, setProcessing] = useState(false);

  const chosen = options.find((o) => o.stop === stop) ?? null;
  const amount = chosen?.amountETB ?? null;
  const stopName = chosen ? t.common.stop(chosen.stop) : "";
  const digitalBlocked = mode === "extend" && amount !== null && amount > 0 && method !== "cash" && !online;

  let blocker: string | null = null;
  if (!chosen) blocker = mode === "extend" ? t.trip.extendTitle : t.trip.earlyTitle;
  else if (amount === null) blocker = t.trip.noRate;
  else if (digitalBlocked) blocker = t.trip.offlineBlocked;

  function confirm() {
    if (blocker || !chosen || amount === null) return;
    const base = { fareIntentId: fare.id, toStopId: chosen.stop };
    if (mode === "early") {
      // Same band: nothing to refund, so no Redat approval is needed.
      addAdjustment({
        ...base,
        type: "early_dropoff_refund",
        amountDeltaETB: amount === 0 ? 0 : -amount,
        method: amount === 0 ? fare.paymentMethod : refundTo,
        status: amount === 0 ? "settled" : "pending_redat",
      });
      onClose();
      return;
    }
    if (amount === 0 || method === "cash") {
      addAdjustment({
        ...base,
        type: "extension",
        amountDeltaETB: amount,
        method: amount === 0 ? fare.paymentMethod : "cash",
        status: amount === 0 ? "settled" : "pending_redat",
      });
      onClose();
      return;
    }
    // Digital: simulated provider confirmation, then settled.
    setProcessing(true);
    setTimeout(() => {
      addAdjustment({ ...base, type: "extension", amountDeltaETB: amount, method, status: "settled" });
      setProcessing(false);
      onClose();
    }, DIGITAL_CONFIRM_MS);
  }

  const label =
    blocker ??
    (mode === "early"
      ? t.trip.confirmEarly(stopName)
      : amount === 0
        ? t.trip.confirmExtendFree(stopName)
        : t.trip.confirmExtend(t.common.money(amount ?? 0), stopName));

  return (
    <div className="space-y-3 rounded-2xl border border-blue-200 bg-blue-50/60 p-3">
      <p className="text-sm font-semibold text-slate-950">
        {mode === "extend" ? t.trip.extendTitle : t.trip.earlyTitle}
      </p>

      {options.length === 0 ? (
        <p className="text-sm text-slate-500">{t.trip.noStops}</p>
      ) : (
        <div role="radiogroup" aria-label={mode === "extend" ? t.trip.extendTitle : t.trip.earlyTitle} className="space-y-1.5">
          {options.map((o) => {
            const active = o.stop === stop;
            const price =
              o.amountETB === null
                ? t.trip.noRate
                : mode === "extend"
                  ? o.amountETB === 0
                    ? t.trip.noExtra
                    : t.trip.extra(t.common.money(o.amountETB))
                  : o.amountETB === 0
                    ? t.trip.noRefund
                    : t.trip.refund(t.common.money(o.amountETB));
            return (
              <button
                key={o.stop}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setStop(o.stop)}
                className={`flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-xl border px-3 py-2 text-left text-sm transition ${
                  active ? "border-blue-700 bg-white ring-1 ring-blue-700" : "border-slate-200 bg-white hover:border-blue-300"
                }`}
              >
                <span className="font-medium text-slate-900">{t.common.stop(o.stop)}</span>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    o.amountETB === null ? "text-amber-700" : "text-slate-600"
                  }`}
                >
                  {price}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {chosen && amount === null && (
        <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {t.route.needsApiRateNotice}
        </p>
      )}

      {mode === "extend" && amount !== null && amount > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-600">{t.trip.payWith}</p>
          <div role="radiogroup" aria-label={t.trip.payWith} className="grid grid-cols-2 gap-1.5">
            {PAYMENT_METHOD_IDS.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={id === method}
                onClick={() => setMethod(id)}
                className={`rounded-lg border px-2 py-1.5 text-xs font-medium ${
                  id === method ? "border-blue-700 bg-white text-blue-900 ring-1 ring-blue-700" : "border-slate-200 bg-white text-slate-700"
                }`}
              >
                {t.method[id].label}
              </button>
            ))}
          </div>
          {method === "cash" && <p className="mt-1.5 text-xs text-slate-600">{t.trip.cashToRedat(t.common.money(amount))}</p>}
        </div>
      )}

      {mode === "early" && amount !== null && amount > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-600">{t.trip.refundTo}</p>
          <div role="radiogroup" aria-label={t.trip.refundTo} className="flex flex-wrap gap-1.5">
            {fare.paymentMethod !== "cash" && (
              <RefundChoice
                active={refundTo === fare.paymentMethod}
                onClick={() => setRefundTo(fare.paymentMethod)}
                label={t.trip.refundReversal(t.method[fare.paymentMethod].label)}
              />
            )}
            <RefundChoice active={refundTo === "cash"} onClick={() => setRefundTo("cash")} label={t.trip.refundCash} />
          </div>
          <p className="mt-1.5 text-xs text-slate-600">{t.trip.redatApproves}</p>
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={processing}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 disabled:opacity-50"
        >
          {t.trip.cancel}
        </button>
        <button
          type="button"
          onClick={confirm}
          disabled={blocker !== null || processing}
          className="min-w-0 flex-1 rounded-xl bg-blue-700 px-3 py-2.5 text-sm font-semibold leading-snug text-white disabled:bg-slate-300 disabled:text-slate-600"
        >
          {processing ? t.trip.processing : label}
        </button>
      </div>
    </div>
  );
}

function RefundChoice({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
        active ? "border-blue-700 bg-white text-blue-900 ring-1 ring-blue-700" : "border-slate-200 bg-white text-slate-700"
      }`}
    >
      {label}
    </button>
  );
}
