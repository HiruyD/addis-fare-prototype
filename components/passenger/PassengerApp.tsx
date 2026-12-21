"use client";

import { useState } from "react";
import { MockNotice } from "@/components/MockNotice";
import { methodLabel } from "@/components/ui";
import type { PaymentMethod, SeatId } from "@/lib/contracts";
import { formatETB, isValidMockPhone, parseWholeBirr } from "@/lib/format";
import { destinationsFor, findFare, originsFor } from "@/lib/routes";
import {
  changeForFare,
  createChangeRecord,
  createFareIntent,
  payFromOfflineBalance,
  setBoarding,
  settleFare,
  useShift,
} from "@/lib/shift-store";
import { BoardingSelector } from "./BoardingSelector";
import { OfflineBalanceIndicator } from "./OfflineBalanceIndicator";
import { PaymentMethodSelector, type CashDraft } from "./PaymentMethodSelector";
import { ReceiptCard } from "./ReceiptCard";
import { RouteStopPicker } from "./RouteStopPicker";

const DIGITAL_CONFIRM_MS = 1400;

export function PassengerApp() {
  const shift = useShift();
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [seatId, setSeatId] = useState<SeatId | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("telebirr");
  const [cash, setCash] = useState<CashDraft>({
    cashReceived: "50",
    recipientPhone: "+251900000000",
    payoutMethod: "telebirr",
  });
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [activeFareId, setActiveFareId] = useState<string | null>(null);

  // Derive valid selections instead of syncing state in effects.
  const origins = originsFor(shift.routeId);
  const originStop = origins.includes(origin) ? origin : (origins[0] ?? "");
  const destinations = destinationsFor(shift.routeId, originStop);
  const destinationStop = destinations.includes(destination)
    ? destination
    : (destinations[0] ?? "");
  const fare = findFare(shift.routeId, originStop, destinationStop);
  const seatFree =
    seatId !== null && shift.seats.find((s) => s.seatId === seatId)?.status === "empty";
  const effectiveSeat = seatFree ? seatId : null;
  const routeLocked = shift.seats.some((s) => s.status !== "empty");

  const activeFare = activeFareId ? shift.fares.find((f) => f.id === activeFareId) : undefined;

  // Validation for the Pay button.
  const received = parseWholeBirr(cash.cashReceived);
  const changeDue = fare && received !== null ? received - fare.amountETB : null;
  let blocker: string | null = null;
  if (!fare) blocker = "Choose a supported trip";
  else if (effectiveSeat === null) blocker = "Pick a free seat";
  else if (method === "cash") {
    if (changeDue === null || changeDue < 0) blocker = "Enter cash that covers the fare";
    else if (changeDue > 0 && !isValidMockPhone(cash.recipientPhone))
      blocker = "Enter a mock +251 number for change";
  } else if (!shift.passengerOnline && shift.offlineBalanceETB < fare.amountETB) {
    blocker = "Offline balance too low";
  }

  function pay() {
    if (blocker || !fare || effectiveSeat === null) return;
    const intent = createFareIntent({
      seatId: effectiveSeat,
      originStop,
      destinationStop,
      amountETB: fare.amountETB,
      paymentMethod: method,
    });
    setActiveFareId(intent.id);
    setSeatId(null);

    if (method === "cash") {
      if (received !== null && received > fare.amountETB) {
        createChangeRecord({
          fareIntentId: intent.id,
          cashReceivedETB: received,
          recipientPhone: cash.recipientPhone,
          payoutMethod: cash.payoutMethod,
        });
      }
      return; // Stays pending until the Weyala accepts the cash.
    }

    if (!shift.passengerOnline) {
      if (!payFromOfflineBalance(intent.id)) settleFare(intent.id, "failed");
      return;
    }

    const outcome = simulateFailure ? "failed" : "paid";
    setTimeout(() => settleFare(intent.id, outcome), DIGITAL_CONFIRM_MS);
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,440px)_1fr]">
      <div className="space-y-4">
        <OfflineBalanceIndicator
          online={shift.passengerOnline}
          balanceETB={shift.offlineBalanceETB}
          queuedCount={shift.offlineQueue.length}
        />

        {activeFare ? (
          <ReceiptCard
            fare={activeFare}
            change={changeForFare(shift, activeFare.id)}
            queuedOffline={shift.offlineQueue.includes(activeFare.id)}
            onDone={() => setActiveFareId(null)}
          />
        ) : (
          <>
            <BoardingSelector
              taxiCode={shift.taxiCode}
              onBoard={(code) => setBoarding(code, shift.routeId)}
            />
            <RouteStopPicker
              routeId={shift.routeId}
              routeLocked={routeLocked}
              originStop={originStop}
              destinationStop={destinationStop}
              seatId={effectiveSeat}
              seats={shift.seats}
              onRoute={(r) => setBoarding(shift.taxiCode, r)}
              onOrigin={setOrigin}
              onDestination={setDestination}
              onSeat={setSeatId}
            />
            <PaymentMethodSelector
              method={method}
              onMethod={setMethod}
              fareETB={fare?.amountETB ?? null}
              cash={cash}
              onCash={setCash}
              online={shift.passengerOnline}
              offlineBalanceETB={shift.offlineBalanceETB}
              qrSeed={`${shift.taxiCode}:${shift.routeId}`}
            />
            <div className="sticky bottom-20 space-y-2 sm:bottom-28">
              <button
                type="button"
                onClick={pay}
                disabled={blocker !== null}
                className="w-full rounded-2xl bg-emerald-600 py-4 text-base font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:bg-slate-300 disabled:shadow-none"
              >
                {blocker ??
                  (method === "cash"
                    ? `Pay ${formatETB(fare!.amountETB)} in cash`
                    : `Pay ${formatETB(fare!.amountETB)} with ${methodLabel(method)}`)}
              </button>
              {method !== "cash" && shift.passengerOnline && (
                <label className="flex items-center justify-center gap-2 text-xs text-slate-500">
                  <input
                    type="checkbox"
                    checked={simulateFailure}
                    onChange={(e) => setSimulateFailure(e.target.checked)}
                  />
                  Simulate a declined payment
                </label>
              )}
            </div>
          </>
        )}
      </div>

      <aside className="hidden space-y-4 lg:block">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
          <h2 className="mb-2 font-semibold text-slate-950">Demo tip</h2>
          <p>
            Open <span className="font-mono">/weyala</span> in a second window. Fares you pay here
            land on the Weyala&apos;s seat manifest, and cash fares wait there to be accepted.
          </p>
        </div>
        <MockNotice />
      </aside>
    </div>
  );
}
