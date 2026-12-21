"use client";

import { useState } from "react";
import { MockNotice } from "@/components/MockNotice";
import type { PayoutMethod, SeatId } from "@/lib/contracts";
import { formatETB, isValidMockPhone, parseWholeBirr } from "@/lib/format";
import { getRoute } from "@/lib/routes";
import {
  createChangeRecord,
  createFareIntent,
  markChangeSent,
  settleFare,
  useShift,
} from "@/lib/shift-store";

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
        aria-label="Cash and change drawer"
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl transition-transform ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-950">Cash &amp; change</h2>
            <p className="text-xs text-slate-500">ዝርዝር · cash in, digital change out</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-4">
          {pendingCash.length > 0 && (
            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
                Cash to accept
              </h3>
              <ul className="space-y-2">
                {pendingCash.map((f) => {
                  const c = shift.changes.find((x) => x.fareIntentId === f.id);
                  return (
                    <li
                      key={f.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2"
                    >
                      <div className="text-sm">
                        <p className="font-semibold text-slate-950">
                          Seat {f.seatId} · {formatETB(f.amountETB)}
                        </p>
                        <p className="text-xs text-slate-600">
                          {c ? `Hands you ${formatETB(c.cashReceivedETB)}` : "Exact cash"} · to{" "}
                          {f.destinationStop}
                        </p>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => settleFare(f.id, "failed")}
                          className="rounded-lg px-2 py-1.5 text-xs text-slate-600 hover:bg-white"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => settleFare(f.id, "paid")}
                          className="rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Accept cash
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
              Change payouts
            </h3>
            {changes.length === 0 ? (
              <p className="text-sm text-slate-500">No change owed yet.</p>
            ) : (
              <ul className="space-y-2">
                {changes.map((c) => {
                  const fare = shift.fares.find((f) => f.id === c.fareIntentId);
                  const canSend = c.status === "pending" && fare?.status === "paid";
                  return (
                    <li
                      key={c.id}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold tabular-nums text-slate-950">
                            {formatETB(c.changeDueETB)}
                            <span className="ml-2 font-mono text-xs font-normal text-slate-500">
                              {c.recipientPhone}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatETB(c.cashReceivedETB)} − {formatETB(c.fareAmountETB)} · seat{" "}
                            {fare?.seatId} · {c.payoutMethod === "telebirr" ? "Telebirr" : "Wallet"}
                          </p>
                        </div>
                        {c.status === "sent" ? (
                          <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">
                            Marked sent (mock)
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canSend}
                            onClick={() => markChangeSent(c.id)}
                            title={canSend ? undefined : "Accept the cash first"}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:bg-slate-300"
                          >
                            Send (simulated)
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
  const route = getRoute(shift.routeId);
  const fares = route?.fares ?? [];
  const emptySeats = shift.seats.filter((s) => s.status === "empty").map((s) => s.seatId);

  const [seat, setSeat] = useState<SeatId | null>(initialSeat);
  const [fareIdx, setFareIdx] = useState(0);
  const [cashReceived, setCashReceived] = useState("50");
  const [phone, setPhone] = useState("+251900000000");
  const [payout, setPayout] = useState<PayoutMethod>("telebirr");
  const [done, setDone] = useState<string | null>(null);

  const seatId = seat !== null && emptySeats.includes(seat) ? seat : (emptySeats[0] ?? null);
  const trip = fares[fareIdx] ?? fares[0];
  const received = parseWholeBirr(cashReceived);
  const changeDue = trip && received !== null ? received - trip.amountETB : null;

  let blocker: string | null = null;
  if (seatId === null) blocker = "No empty seats";
  else if (!trip) blocker = "No trips on this route";
  else if (changeDue === null || changeDue < 0) blocker = "Cash must cover the fare";
  else if (changeDue > 0 && !isValidMockPhone(phone)) blocker = "Enter a mock +251 number";

  function submit() {
    if (blocker || seatId === null || !trip || received === null) return;
    const intent = createFareIntent({
      seatId,
      originStop: trip.originStop,
      destinationStop: trip.destinationStop,
      amountETB: trip.amountETB,
      paymentMethod: "cash",
    });
    if (received > trip.amountETB) {
      createChangeRecord({
        fareIntentId: intent.id,
        cashReceivedETB: received,
        recipientPhone: phone,
        payoutMethod: payout,
      });
    }
    settleFare(intent.id, "paid");
    setDone(`Seat ${seatId}: ${formatETB(trip.amountETB)} cash recorded`);
    setSeat(null);
  }

  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
        Walk-in cash fare
      </h3>
      <div className="space-y-3 rounded-xl bg-slate-50 p-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs font-medium text-slate-600">
            Seat
            <select
              value={seatId ?? ""}
              onChange={(e) => setSeat(Number(e.target.value) as SeatId)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
            >
              {emptySeats.map((s) => (
                <option key={s} value={s}>
                  Seat {s}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-medium text-slate-600">
            Trip
            <select
              value={fareIdx}
              onChange={(e) => setFareIdx(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
            >
              {fares.map((f, i) => (
                <option key={`${f.originStop}-${f.destinationStop}`} value={i}>
                  {f.originStop} → {f.destinationStop} ({f.amountETB})
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-[auto_1fr_auto] items-end gap-2">
          <label className="text-xs font-medium text-slate-600">
            Cash received
            <input
              inputMode="numeric"
              value={cashReceived}
              onChange={(e) => setCashReceived(e.target.value)}
              className="mt-1 w-24 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm tabular-nums"
            />
          </label>
          <label className="text-xs font-medium text-slate-600">
            Change to phone / wallet
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value.trim())}
              inputMode="tel"
              disabled={changeDue === 0}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 font-mono text-sm disabled:opacity-40"
            />
          </label>
          <select
            aria-label="Payout method"
            value={payout}
            onChange={(e) => setPayout(e.target.value as PayoutMethod)}
            disabled={changeDue === 0}
            className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm disabled:opacity-40"
          >
            <option value="telebirr">Telebirr</option>
            <option value="wallet">Wallet</option>
          </select>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm">
          <span className="text-slate-500">changeDueETB</span>
          <span className="font-semibold tabular-nums text-slate-950">
            {changeDue !== null && changeDue >= 0 ? formatETB(changeDue) : "—"}
          </span>
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={blocker !== null}
          className="w-full rounded-lg bg-slate-950 py-2.5 text-sm font-semibold text-white disabled:bg-slate-300"
        >
          {blocker ?? "Record cash fare"}
        </button>
        {done && <p className="text-xs text-emerald-700">{done}</p>}
      </div>
    </section>
  );
}
