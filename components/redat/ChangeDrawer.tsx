"use client";

import { useState } from "react";
import { MockNotice } from "@/components/MockNotice";
import type { PayoutMethod, SeatId } from "@/lib/contracts";
import { isValidMockPhone, parseWholeBirr } from "@/lib/format";
import { pendingAdjustment } from "@/lib/adjustments";
import { destinationsFor, isBonusSeat, originsFor, parseSeatId } from "@/lib/routes";
import { quoteTrip } from "@/lib/tariff";
import {
  createChangeRecord,
  createFareIntent,
  markChangeSent,
  settleAdjustment,
  settleFare,
  useShift,
} from "@/lib/shift-store";
import { useT } from "@/lib/useI18n";

/**
 * Cash-to-digital change drawer: accept cash fares, record walk-in cash
 * fares, and mark simulated change payouts (`changeDueETB`) as sent.
 */
export function ChangeDrawer({
  open,
  onClose,
  initialSeat,
}: {
  open: boolean;
  onClose: () => void;
  initialSeat: SeatId | null;
}) {
  const shift = useShift();
  const t = useT();
  const pendingCash = shift.fares.filter(
    (f) => f.paymentMethod === "cash" && f.status === "pending",
  );
  const changes = [...shift.changes].reverse();

  return (
    <>
      <div
        aria-hidden
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-slate-950/30 transition-opacity ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        aria-label={t.drawer.title}
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl transition-transform ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-semibold text-slate-950">{t.drawer.title}</h2>
            <p className="text-xs text-slate-500">{t.drawer.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            {t.common.close}
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-4">
          <TripChanges />

          {pendingCash.length > 0 && (
            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
                {t.drawer.toAccept}
              </h3>
              <ul className="space-y-2">
                {pendingCash.map((f) => {
                  const c = shift.changes.find((x) => x.fareIntentId === f.id);
                  return (
                    <li
                      key={f.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2"
                    >
                      <div className="min-w-0 text-sm">
                        <p className="font-semibold text-slate-950">
                          {t.common.seat(f.seatId)} · {t.common.money(f.amountETB)}
                        </p>
                        <p className="text-xs text-slate-600">
                          {c ? t.drawer.handsYou(t.common.money(c.cashReceivedETB)) : t.drawer.exactCash} ·{" "}
                          {t.drawer.toStop(t.common.stop(f.destinationStop))}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => settleFare(f.id, "failed")}
                          className="rounded-lg px-2 py-1.5 text-xs text-slate-600 hover:bg-white"
                        >
                          {t.drawer.decline}
                        </button>
                        <button
                          type="button"
                          onClick={() => settleFare(f.id, "paid")}
                          className="rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          {t.drawer.accept}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <WalkInForm key={initialSeat ?? "none"} initialSeat={initialSeat} />

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
              {t.drawer.payoutsTitle}
            </h3>
            {changes.length === 0 ? (
              <p className="text-sm text-slate-500">{t.drawer.noChange}</p>
            ) : (
              <ul className="space-y-2">
                {changes.map((c) => {
                  const fare = shift.fares.find((f) => f.id === c.fareIntentId);
                  const canSend = c.status === "pending" && fare?.status === "paid";
                  return (
                    <li key={c.id} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold tabular-nums text-slate-950">
                            {t.common.money(c.changeDueETB)}
                            <span className="ml-2 font-mono text-xs font-normal text-slate-500">
                              {c.recipientPhone}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500">
                            {fare &&
                              t.drawer.breakdown(
                                t.common.money(c.cashReceivedETB),
                                t.common.money(c.fareAmountETB),
                                fare.seatId,
                                t.payout[c.payoutMethod],
                              )}
                          </p>
                        </div>
                        {c.status === "sent" ? (
                          <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">
                            {t.drawer.sent}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canSend}
                            onClick={() => markChangeSent(c.id)}
                            title={canSend ? undefined : t.drawer.acceptFirst}
                            className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white disabled:bg-slate-300"
                          >
                            {t.drawer.send}
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <MockNotice />
        </div>
      </aside>
    </>
  );
}

/** Record a cash fare for a passenger who boarded without the app. */
function WalkInForm({ initialSeat }: { initialSeat: SeatId | null }) {
  const shift = useShift();
  const t = useT();
  const origins = originsFor(shift.routeId);
  // Empty seats, skipping bonus seats the Redat hasn't revealed.
  const emptySeats = shift.seats
    .filter((s) => s.status === "empty")
    .map((s) => s.seatId)
    .filter((id) => !isBonusSeat(id) || shift.bonusVisible.includes(id));

  const [seat, setSeat] = useState<SeatId | null>(initialSeat);
  const [fromStop, setFromStop] = useState("");
  const [toStop, setToStop] = useState("");
  const [cashReceived, setCashReceived] = useState("50");
  const [phone, setPhone] = useState("+251900000000");
  const [payout, setPayout] = useState<PayoutMethod>("telebirr");
  const [done, setDone] = useState<{ seat: SeatId; amountETB: number } | null>(null);

  const seatId = seat !== null && emptySeats.includes(seat) ? seat : (emptySeats[0] ?? null);
  // Derive valid stops (no effects); fare comes from the internal stop-pair tariff.
  const origin = origins.includes(fromStop) ? fromStop : (origins[0] ?? "");
  const dests = destinationsFor(shift.routeId, origin);
  const dest = dests.includes(toStop) ? toStop : (dests[0] ?? "");
  const quote = quoteTrip(shift.routeId, origin, dest);
  const trip = quote.status === "quoted" ? { originStop: origin, destinationStop: dest, amountETB: quote.amountETB } : null;
  const received = parseWholeBirr(cashReceived);
  const changeDue = trip && received !== null ? received - trip.amountETB : null;

  let blocker: string | null = null;
  if (seatId === null) blocker = t.drawer.noEmpty;
  else if (quote.status === "unknown_trip") blocker = t.drawer.noTrips;
  else if (!trip) blocker = t.cta.rateNeeded;
  else if (changeDue === null || changeDue < 0) blocker = t.drawer.cashMustCover;
  else if (changeDue > 0 && !isValidMockPhone(phone)) blocker = t.drawer.enterPhone;

  function submit() {
    if (blocker || seatId === null || !trip || received === null) return;
    const intent = createFareIntent({
      seatId,
      originStop: trip.originStop,
      destinationStop: trip.destinationStop,
      amountETB: trip.amountETB,
      paymentMethod: "cash",
    });
    if (!intent) return; // Seat was taken or hidden meanwhile.
    if (received > trip.amountETB) {
      createChangeRecord({
        fareIntentId: intent.id,
        cashReceivedETB: received,
        recipientPhone: phone,
        payoutMethod: payout,
      });
    }
    settleFare(intent.id, "paid");
    setDone({ seat: seatId, amountETB: trip.amountETB });
    setSeat(null);
  }

  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
        {t.drawer.walkInTitle}
      </h3>
      <div className="space-y-3 rounded-xl bg-slate-50 p-3">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
          <label className="text-xs font-medium text-slate-600">
            {t.drawer.seat}
            <select
              value={seatId ?? ""}
              onChange={(e) => setSeat(parseSeatId(e.target.value))}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
            >
              {emptySeats.map((s) => (
                <option key={s} value={s}>
                  {t.common.seat(s)}
                </option>
              ))}
            </select>
          </label>
          <div className="min-w-0 text-xs font-medium text-slate-600">
            {t.drawer.trip}
            <p className="mt-1 rounded-lg bg-white px-2 py-2 text-sm font-semibold tabular-nums text-slate-900">
              {trip ? t.common.money(trip.amountETB) : t.trip.noRate}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="min-w-0 text-xs font-medium text-slate-600">
            {t.route.from}
            <select
              value={origin}
              onChange={(e) => setFromStop(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
            >
              {origins.map((o) => (
                <option key={o} value={o}>
                  {t.common.stop(o)}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-0 text-xs font-medium text-slate-600">
            {t.route.to}
            <select
              value={dest}
              onChange={(e) => setToStop(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
            >
              {dests.map((d) => (
                <option key={d} value={d}>
                  {t.common.stop(d)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {quote.status === "needs_api_rate" && (
          <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {t.route.needsApiRateNotice}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs font-medium text-slate-600">
            {t.drawer.cashReceived}
            <input
              inputMode="numeric"
              value={cashReceived}
              onChange={(e) => setCashReceived(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm tabular-nums"
            />
          </label>
          <label className="text-xs font-medium text-slate-600">
            {t.drawer.payoutAria}
            <select
              value={payout}
              onChange={(e) => setPayout(e.target.value as PayoutMethod)}
              disabled={changeDue === 0}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm disabled:opacity-40"
            >
              <option value="telebirr">{t.payout.telebirr}</option>
              <option value="wallet">{t.payout.wallet}</option>
            </select>
          </label>
          <label className="col-span-2 text-xs font-medium text-slate-600">
            {t.drawer.changeToPhone}
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value.trim())}
              inputMode="tel"
              disabled={changeDue === 0}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-2 font-mono text-sm disabled:opacity-40"
            />
          </label>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm">
          <span className="text-slate-500">{t.drawer.changeDue}</span>
          <span className="font-semibold tabular-nums text-slate-950">
            {changeDue !== null && changeDue >= 0 ? t.common.money(changeDue) : "—"}
          </span>
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={blocker !== null}
          className="w-full rounded-lg bg-slate-950 px-3 py-2.5 text-sm font-semibold text-white disabled:bg-slate-300"
        >
          {blocker ?? t.drawer.record}
        </button>
        {done && (
          <p className="text-xs text-emerald-700">
            {t.drawer.recorded(done.seat, t.common.money(done.amountETB))}
          </p>
        )}
      </div>
    </section>
  );
}

/**
 * Pending extensions / early-drop-off refunds for the Redat to settle.
 * Refunds are logged separately from gross fares; settling one frees the seat.
 */
function TripChanges() {
  const shift = useShift();
  const t = useT();
  const items = shift.fares.flatMap((f) => {
    const a = pendingAdjustment(f);
    return a ? [{ fare: f, a }] : [];
  });
  if (items.length === 0) return null;
  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">{t.review.title}</h3>
      <ul className="space-y-2">
        {items.map(({ fare, a }) => {
          const m = t.common.money(Math.abs(a.amountDeltaETB));
          const from = t.common.stop(a.fromStopId);
          const to = t.common.stop(a.toStopId);
          const isExt = a.type === "extension";
          return (
            <li
              key={a.id}
              className={`space-y-2 rounded-xl border px-3 py-2 ${isExt ? "border-violet-200 bg-violet-50" : "border-rose-200 bg-rose-50"}`}
            >
              <div className="text-sm">
                <p className="font-semibold text-slate-950">
                  {isExt ? t.review.badgeExtension(m) : t.review.badgeRefund(m)}
                </p>
                <p className="text-xs text-slate-600">
                  {isExt ? t.review.extensionRow(fare.seatId, from, to) : t.review.refundRow(fare.seatId, to, from)}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {isExt ? (
                  <button
                    type="button"
                    onClick={() => settleAdjustment(fare.id, a.id)}
                    className="rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    {t.review.acceptCash(m)}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => settleAdjustment(fare.id, a.id, { refundMethod: "cash" })}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        a.method === "cash" ? "bg-slate-950 text-white" : "border border-slate-300 bg-white text-slate-800"
                      }`}
                    >
                      {t.review.refundCash(m)}
                    </button>
                    {fare.paymentMethod !== "cash" && (
                      <button
                        type="button"
                        onClick={() => settleAdjustment(fare.id, a.id, { refundMethod: fare.paymentMethod })}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          a.method !== "cash" ? "bg-slate-950 text-white" : "border border-slate-300 bg-white text-slate-800"
                        }`}
                      >
                        {t.review.refundDigital(m, t.method[fare.paymentMethod].label)}
                      </button>
                    )}
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-slate-500">{t.review.note}</p>
    </section>
  );
}
