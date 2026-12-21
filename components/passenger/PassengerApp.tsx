"use client";

import { useState } from "react";
import { methodLabel } from "@/components/ui";
import type { PaymentMethod, SeatId } from "@/lib/contracts";
import {
  formatETB,
  isValidMockPhone,
  isValidTaxiCode,
  normalizeTaxiCode,
  parseWholeBirr,
} from "@/lib/format";
import { destinationsFor, findFare, originsFor } from "@/lib/routes";
import {
  createChangeRecord,
  createFareIntent,
  payFromOfflineBalance,
  setBoarding,
  settleFare,
  useShift,
} from "@/lib/shift-store";
import { BoardTaxiStep } from "./BoardTaxiStep";
import { PayStep, type CashDraft } from "./PayStep";
import { ReceiptPanel } from "./ReceiptPanel";
import { RouteStep } from "./RouteStep";
import { SeatStep } from "./SeatStep";
import { PrimaryButton, SlideShell } from "./SlideShell";

const DIGITAL_CONFIRM_MS = 1400;
const RECEIPT_STEP = 4;

/**
 * Passenger flow v2: one activity per slide.
 * 01 Board taxi → 02 Route & destination → 03 Seats → 04 Tariff & payment → receipt.
 */
export function PassengerApp() {
  const shift = useShift();

  const [step, setStep] = useState(0);
  const [codeDraft, setCodeDraft] = useState("");
  const [boardedCode, setBoardedCode] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [selected, setSelected] = useState<SeatId[]>([]);
  const [agreedTotal, setAgreedTotal] = useState<number | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("telebirr");
  const [cash, setCash] = useState<CashDraft>({
    cashReceived: "100",
    recipientPhone: "+251900000000",
    payoutMethod: "telebirr",
  });
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [bookingIds, setBookingIds] = useState<string[]>([]);

  // ---- Derived state (no effects) ----
  const code = normalizeTaxiCode(codeDraft);
  const codeOk = isValidTaxiCode(code);

  const origins = originsFor(shift.routeId);
  const originStop = origins.includes(origin) ? origin : (origins[0] ?? "");
  const destinations = destinationsFor(shift.routeId, originStop);
  const destinationStop = destinations.includes(destination)
    ? destination
    : (destinations[0] ?? "");
  const fare = findFare(shift.routeId, originStop, destinationStop);
  const fareETB = fare?.amountETB ?? null;
  const routeLocked = shift.seats.some((s) => s.status !== "empty");

  // Drop any selected seat that someone else has taken meanwhile.
  const freeSeats = new Set(
    shift.seats.filter((s) => s.status === "empty").map((s) => s.seatId),
  );
  const seats = selected.filter((s) => freeSeats.has(s));
  const totalETB = (fareETB ?? 0) * seats.length;
  // Agreement is tied to the exact total; changing seats or trip clears it.
  const agreed = agreedTotal !== null && agreedTotal === totalETB && totalETB > 0;

  const received = parseWholeBirr(cash.cashReceived);
  const changeDue = received !== null ? received - totalETB : null;

  const booking = bookingIds
    .map((id) => shift.fares.find((f) => f.id === id))
    .filter((f) => f !== undefined);
  const bookingChange = shift.changes.find((c) => bookingIds.includes(c.fareIntentId));

  function payBlocker(): string | null {
    if (!agreed) return "Agree to the tariff to continue";
    if (method === "cash") {
      if (changeDue === null || changeDue < 0) return "Enter cash that covers the fare";
      if (changeDue > 0 && !isValidMockPhone(cash.recipientPhone))
        return "Enter a mock +251 number for change";
      return null;
    }
    if (!shift.passengerOnline && shift.offlineBalanceETB < totalETB)
      return "Offline balance too low";
    return null;
  }

  // What blocks leaving each step.
  const blockers: (string | null)[] = [
    codeOk ? null : "Enter a taxi code",
    fare ? null : "Choose a listed trip",
    seats.length > 0 ? null : "Select at least one seat",
    payBlocker(),
  ];

  function goNext() {
    if (step >= RECEIPT_STEP || blockers[step] !== null) return;
    if (step === 0) {
      setBoarding(code, shift.routeId);
      setBoardedCode(code);
    }
    if (step === 3) return pay();
    setStep(step + 1);
  }

  function goBack() {
    if (step > 0 && step < RECEIPT_STEP) setStep(step - 1);
  }

  function toggleSeat(id: SeatId) {
    setSelected((cur) => (cur.includes(id) ? cur.filter((s) => s !== id) : [...cur, id]));
  }

  function pay() {
    if (!fare) return;
    const ordered = [...seats].sort((a, b) => a - b);
    // One FareIntent per seat: SPEC's FareIntent.seatId is a single seat.
    const intents = ordered.map((seatId) =>
      createFareIntent({
        seatId,
        originStop,
        destinationStop,
        amountETB: fare.amountETB,
        paymentMethod: method,
      }),
    );
    setBookingIds(intents.map((i) => i.id));
    setSelected([]);
    setAgreedTotal(null);
    setStep(RECEIPT_STEP);

    if (method === "cash") {
      // One change payout, attached to the first seat's intent. Its
      // cashReceivedETB is the cash allocated to that seat, so SPEC's rules hold:
      // fareAmountETB === intent.amountETB, changeDueETB = cashReceived - fare.
      if (changeDue !== null && changeDue > 0) {
        createChangeRecord({
          fareIntentId: intents[0].id,
          cashReceivedETB: fare.amountETB + changeDue,
          recipientPhone: cash.recipientPhone,
          payoutMethod: cash.payoutMethod,
        });
      }
      return; // Stays pending until the Weyala accepts the cash.
    }

    if (!shift.passengerOnline) {
      for (const i of intents) if (!payFromOfflineBalance(i.id)) settleFare(i.id, "failed");
      return;
    }

    const outcome = simulateFailure ? "failed" : "paid";
    setTimeout(() => intents.forEach((i) => settleFare(i.id, outcome)), DIGITAL_CONFIRM_MS);
  }

  function newBooking() {
    setBookingIds([]);
    setStep(2);
  }

  const ctaLabels = [
    "Next: Select Route",
    "Next: Select Seats",
    "Confirm & Review Tariff",
    method === "cash"
      ? `Pay ${formatETB(totalETB)} in Cash`
      : `Pay ${formatETB(totalETB)} via ${methodLabel(method)}`,
  ];
  const stepBlocker = step < RECEIPT_STEP ? blockers[step] : null;

  const footer =
    step === RECEIPT_STEP ? (
      <PrimaryButton onClick={newBooking}>Book more seats</PrimaryButton>
    ) : (
      <PrimaryButton onClick={goNext} disabled={stepBlocker !== null}>
        {stepBlocker ?? ctaLabels[step]}
      </PrimaryButton>
    );

  return (
    <SlideShell
      step={step}
      onBack={step > 0 && step < RECEIPT_STEP ? goBack : null}
      onSwipe={(dir) => (dir === "back" ? goBack() : step < 3 ? goNext() : undefined)}
      progressLabel={step === RECEIPT_STEP ? "Done" : undefined}
      footer={footer}
      slides={[
        <BoardTaxiStep
          key="board"
          draft={codeDraft}
          onDraft={setCodeDraft}
          boardedCode={boardedCode}
          onScanned={(c) => {
            setCodeDraft(c);
            setBoarding(c, shift.routeId);
            setBoardedCode(c);
            setStep(1);
          }}
        />,
        <RouteStep
          key="route"
          routeId={shift.routeId}
          routeLocked={routeLocked}
          origins={origins}
          destinations={destinations}
          originStop={originStop}
          destinationStop={destinationStop}
          fareETB={fareETB}
          onRoute={(r) => setBoarding(shift.taxiCode, r)}
          onOrigin={setOrigin}
          onDestination={setDestination}
        />,
        <SeatStep
          key="seats"
          taxiCode={shift.taxiCode}
          fareETB={fareETB}
          seats={shift.seats}
          selected={seats}
          onToggle={toggleSeat}
        />,
        <PayStep
          key="pay"
          seats={seats}
          fareETB={fareETB}
          totalETB={totalETB}
          agreed={agreed}
          onAgree={(v) => setAgreedTotal(v ? totalETB : null)}
          method={method}
          onMethod={setMethod}
          cash={cash}
          onCash={setCash}
          online={shift.passengerOnline}
          offlineBalanceETB={shift.offlineBalanceETB}
          queuedCount={shift.offlineQueue.length}
          qrSeed={`${shift.taxiCode}:${shift.routeId}`}
          simulateFailure={simulateFailure}
          onSimulateFailure={setSimulateFailure}
        />,
        <ReceiptPanel
          key="receipt"
          fares={booking}
          change={bookingChange}
          queuedIds={shift.offlineQueue}
        />,
      ]}
    />
  );
}
