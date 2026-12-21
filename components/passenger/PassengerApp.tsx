"use client";

import { useState } from "react";
import type { PaymentMethod, SeatId } from "@/lib/contracts";
import {
  isValidMockPhone,
  isValidTaxiCode,
  normalizeTaxiCode,
  parseWholeBirr,
} from "@/lib/format";
import { destinationsFor, findFare, originsFor } from "@/lib/routes";
import { calculateMinibusFareETB, type TariffQuote } from "@/lib/tariff";
import {
  createChangeRecord,
  createFareIntent,
  payFromOfflineBalance,
  setBoarding,
  settleFare,
  useShift,
} from "@/lib/shift-store";
import { useT } from "@/lib/useI18n";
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
  const t = useT();

  const [step, setStep] = useState(0);
  const [codeDraft, setCodeDraft] = useState("");
  const [boardedCode, setBoardedCode] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [distanceDraft, setDistanceDraft] = useState("");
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
  const [bookingQuote, setBookingQuote] = useState<TariffQuote | null>(null);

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
  const distanceKm = distanceDraft.trim() !== "" ? Number(distanceDraft) : NaN;
  const quote = calculateMinibusFareETB(distanceKm);
  const fareETB = fare && quote.status === "quoted" ? quote.amountETB : null;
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
    if (!agreed) return t.cta.agreeFirst;
    if (method === "cash") {
      if (changeDue === null || changeDue < 0) return t.cta.cashCover;
      if (changeDue > 0 && !isValidMockPhone(cash.recipientPhone)) return t.cta.phoneNeeded;
      return null;
    }
    if (!shift.passengerOnline && shift.offlineBalanceETB < totalETB) return t.cta.offlineLow;
    return null;
  }

  // What blocks leaving each step.
  const blockers: (string | null)[] = [
    codeOk ? null : t.cta.enterCode,
    !fare ? t.cta.chooseTrip : fareETB === null ? t.cta.rateNeeded : null,
    seats.length > 0 ? null : t.cta.selectSeat,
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
    if (!fare || fareETB === null || quote.status !== "quoted") return;
    const ordered = [...seats].sort((a, b) => a - b);
    // One FareIntent per seat: SPEC's FareIntent.seatId is a single seat.
    const intents = ordered.map((seatId) =>
      createFareIntent({
        seatId,
        originStop,
        destinationStop,
        amountETB: fareETB,
        paymentMethod: method,
      }),
    );
    setBookingIds(intents.map((i) => i.id));
    setBookingQuote(quote);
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
          cashReceivedETB: fareETB + changeDue,
          recipientPhone: cash.recipientPhone,
          payoutMethod: cash.payoutMethod,
        });
      }
      return; // Stays pending until the Redat accepts the cash.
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
    t.cta.nextRoute,
    t.cta.nextSeats,
    t.cta.confirm,
    method === "cash"
      ? t.cta.payCash(t.common.money(totalETB))
      : t.cta.payVia(t.common.money(totalETB), t.method[method].label),
  ];
  const stepBlocker = step < RECEIPT_STEP ? blockers[step] : null;

  const footer =
    step === RECEIPT_STEP ? (
      <PrimaryButton onClick={newBooking}>{t.cta.bookMore}</PrimaryButton>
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
      progressLabel={step === RECEIPT_STEP ? t.shell.done : undefined}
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
          quote={quote}
          distanceDraft={distanceDraft}
          onDistance={(value) => { setDistanceDraft(value); setAgreedTotal(null); }}
          onRoute={(r) => { setBoarding(shift.taxiCode, r); setDistanceDraft(""); setAgreedTotal(null); }}
          onOrigin={(s) => { setOrigin(s); setDistanceDraft(""); setAgreedTotal(null); }}
          onDestination={(s) => { setDestination(s); setDistanceDraft(""); setAgreedTotal(null); }}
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
          quote={quote}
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
          quote={bookingQuote}
          change={bookingChange}
          queuedIds={shift.offlineQueue}
        />,
      ]}
    />
  );
}
