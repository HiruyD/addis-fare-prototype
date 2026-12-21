"use client";

import { useState, type FormEvent } from "react";
import routes from "@/data/mock-routes.json";
import type { FareIntent, PaymentMethod, SeatId, SeatState } from "@/lib/contracts";

const taxiCodes = ["AA-4182", "AA-4907"] as const;
const methods: { value: PaymentMethod; label: string; detail: string }[] = [
  { value: "telebirr", label: "Telebirr", detail: "Mock mobile wallet" },
  { value: "cbe_birr", label: "CBE Birr", detail: "Mock mobile banking" },
  { value: "bank_qr", label: "Bank QR", detail: "Simulated QR payment" },
  { value: "cash", label: "Cash", detail: "Preview digital change" },
];

type Receipt = { intents: FareIntent[]; totalETB: number; changeDueETB: number | null };

export default function PassengerPage() {
  const [taxiCode, setTaxiCode] = useState("");
  const [routeId, setRouteId] = useState(routes[0].routeId);
  const [originStop, setOriginStop] = useState(routes[0].stops[0]);
  const [destinationStop, setDestinationStop] = useState(routes[0].stops[1]);
  const [selectedSeats, setSelectedSeats] = useState<SeatId[]>([]);
  const [agreed, setAgreed] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [cashGiven, setCashGiven] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const route = routes.find((item) => item.routeId === routeId) ?? routes[0];
  const originStops = route.stops.slice(0, -1);
  const possibleFares = route.fares.filter((item) => item.originStop === originStop);
  const fare = possibleFares.find((item) => item.destinationStop === destinationStop);
  const totalETB = (fare?.amountETB ?? 0) * selectedSeats.length;
  const cashValid = cashGiven === "" || (/^\d+$/.test(cashGiven) && Number(cashGiven) >= totalETB);
  const changeDueETB = cashGiven !== "" && cashValid ? Number(cashGiven) - totalETB : null;
  const canPay = Boolean(taxiCode && fare && selectedSeats.length && agreed && paymentMethod && (paymentMethod !== "cash" || cashValid));

  // An illustrative, taxi-specific occupancy snapshot. Nothing is reserved on a server.
  const occupied = taxiCode === "AA-4907" ? [2, 8, 12] : [3, 7, 11];
  const seatStates: SeatState[] = Array.from({ length: 14 }, (_, index) => {
    const seatId = (index + 1) as SeatId;
    const status: SeatState["status"] = occupied.includes(seatId)
      ? seatId === occupied[1] ? "pending" : seatId === occupied[2] ? "paid_cash" : "paid_digital"
      : "empty";
    return { seatId, status, destinationStop: status === "empty" ? null : route.stops[route.stops.length - 1] };
  });

  function resetTariffChoice() {
    setSelectedSeats([]);
    setAgreed(false);
  }

  function chooseRoute(nextId: string) {
    const next = routes.find((item) => item.routeId === nextId) ?? routes[0];
    setRouteId(next.routeId);
    setOriginStop(next.stops[0]);
    setDestinationStop(next.fares[0].destinationStop);
    resetTariffChoice();
  }

  function chooseOrigin(nextOrigin: string) {
    setOriginStop(nextOrigin);
    setDestinationStop(route.fares.find((item) => item.originStop === nextOrigin)?.destinationStop ?? "");
    resetTariffChoice();
  }

  function toggleSeat(seatId: SeatId) {
    setSelectedSeats((current) => current.includes(seatId)
      ? current.filter((id) => id !== seatId)
      : [...current, seatId].sort((a, b) => a - b));
    setAgreed(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canPay || !fare || !paymentMethod) return;
    const createdAt = new Date().toISOString();
    const intents: FareIntent[] = selectedSeats.map((seatId) => ({
      id: `fare_${crypto.randomUUID()}`,
      taxiCode,
      routeId: route.routeId,
      originStop,
      destinationStop,
      amountETB: fare.amountETB,
      seatId,
      paymentMethod,
      status: "paid",
      createdAt,
    }));
    setReceipt({ intents, totalETB, changeDueETB: paymentMethod === "cash" ? changeDueETB : null });
  }

  if (receipt) {
    const first = receipt.intents[0];
    return (
      <main className="min-h-screen bg-[#f6f7f2] px-4 py-8 text-slate-900">
        <div className="mx-auto max-w-md rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-800" aria-hidden="true">✓</div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Addis Fare · Demo receipt</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Ride confirmed</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">Mock payment complete. No money was charged, transferred, or reserved.</p>
          <div className="mt-7 space-y-4 border-y border-slate-200 py-5 text-sm">
            <ReceiptRow label="Taxi" value={first.taxiCode} />
            <ReceiptRow label="Route" value={`${first.originStop} → ${first.destinationStop}`} />
            <ReceiptRow label="Seats" value={receipt.intents.map((item) => item.seatId).join(", ")} />
            <ReceiptRow label="Payment" value={methods.find((item) => item.value === first.paymentMethod)?.label ?? first.paymentMethod} />
            <ReceiptRow label="Status" value="Paid · simulated" />
            {receipt.changeDueETB !== null && <ReceiptRow label="Digital change due" value={`${receipt.changeDueETB} ETB · preview only`} />}
          </div>
          <div className="mt-5 flex items-end justify-between"><span className="font-medium">Total</span><strong className="text-3xl">{receipt.totalETB} ETB</strong></div>
          <p className="mt-4 text-xs text-slate-500">{new Date(first.createdAt).toLocaleString()} · {receipt.intents.length} mock fare intent{receipt.intents.length === 1 ? "" : "s"}</p>
          <button type="button" onClick={() => { setReceipt(null); resetTariffChoice(); setCashGiven(""); setPaymentMethod(null); }} className="mt-8 min-h-12 w-full rounded-2xl border border-emerald-800 px-4 font-semibold text-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">Start another fare</button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f6f7f2] pb-28 text-slate-900">
      <div className="mx-auto max-w-2xl px-4 pt-6 sm:px-6 sm:pt-10">
        <header className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Addis Fare · Passenger</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Book your seat</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">A quick phone test for minibus fares. All routes, seats, and payments are simulated.</p>
        </header>
        <form id="fare-form" onSubmit={submit} className="space-y-4">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="board-heading">
            <Step number="01" title="Board a taxi" id="board-heading" />
            <label htmlFor="taxi" className="mt-5 block text-sm font-medium">Taxi code</label>
            <div className="mt-2 flex gap-2">
              <select id="taxi" value={taxiCode} onChange={(event) => { setTaxiCode(event.target.value); resetTariffChoice(); }} className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-emerald-700">
                <option value="">Select taxi</option>
                {taxiCodes.map((code) => <option key={code} value={code}>{code}</option>)}
              </select>
              <button type="button" onClick={() => { setTaxiCode("AA-4182"); resetTariffChoice(); }} className="min-h-12 rounded-xl bg-emerald-50 px-4 text-sm font-semibold text-emerald-900 focus-visible:outline-2 focus-visible:outline-emerald-700">Scan QR</button>
            </div>
            <p className="mt-2 text-xs text-slate-500">Scan QR simulates reading AA-4182. No camera access is needed.</p>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="route-heading">
            <Step number="02" title="Choose your trip" id="route-heading" />
            <div className="mt-5 space-y-4">
              <Field label="Route" id="route" value={routeId} onChange={chooseRoute} options={routes.map((item) => ({value:item.routeId,label:item.stops.join(" → ")}))} />
              <div className="grid grid-cols-2 gap-3">
                <Field label="From" id="origin" value={originStop} onChange={chooseOrigin} options={originStops.map((stop) => ({value:stop,label:stop}))} />
                <Field label="To" id="destination" value={destinationStop} onChange={(value) => {setDestinationStop(value); resetTariffChoice();}} options={possibleFares.map((item) => ({value:item.destinationStop,label:item.destinationStop}))} />
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between rounded-2xl bg-emerald-50 p-4"><span className="text-sm text-emerald-950">Mock per-seat tariff</span><strong className="text-xl text-emerald-950">{fare?.amountETB ?? "—"} ETB</strong></div>
            <p className="mt-2 text-xs text-slate-500">Illustrative values from the shared route fixture in SPEC.md; not official fares.</p>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="seat-heading">
            <Step number="03" title="Select seats" id="seat-heading" />
            <p className="mt-2 text-sm text-slate-600">Tap one or more seats for you and your companions.</p>
            <div className="mx-auto mt-5 max-w-xs rounded-[2rem] border-2 border-slate-200 bg-slate-50 p-4">
              <div className="mb-5 flex justify-end"><span className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-500">Driver</span></div>
              <div className="grid grid-cols-[1fr_1fr_0.45fr_1fr] gap-2" aria-label="Fourteen passenger seats">
                {seatStates.map((seat) => {
                  const unavailable = seat.status !== "empty";
                  const chosen = selectedSeats.includes(seat.seatId);
                  return <button key={seat.seatId} type="button" disabled={unavailable || !taxiCode} aria-pressed={chosen} aria-label={`Seat ${seat.seatId}, ${unavailable ? "occupied" : chosen ? "selected" : "available"}`} onClick={() => toggleSeat(seat.seatId)} className={`min-h-12 rounded-xl border text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${seat.seatId % 3 === 0 ? "col-start-4 " : ""}${unavailable ? "cursor-not-allowed border-slate-200 bg-slate-200 text-slate-500" : chosen ? "border-emerald-800 bg-emerald-800 text-white" : "border-slate-300 bg-white text-slate-800"}`}>{seat.seatId}</button>;
                })}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600"><span>□ Available</span><span className="text-emerald-800">■ Selected</span><span className="text-slate-400">■ Occupied</span></div>
            <p className="mt-3 text-sm font-medium">Selected: {selectedSeats.length ? selectedSeats.join(", ") : "None yet"}</p>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="tariff-heading">
            <Step number="04" title="Agree to the tariff" id="tariff-heading" />
            <div className="mt-5 flex items-center justify-between text-sm"><span>{fare?.amountETB ?? 0} ETB per seat × {selectedSeats.length} seat{selectedSeats.length === 1 ? "" : "s"}</span><strong className="text-xl">{totalETB} ETB</strong></div>
            <label className="mt-5 flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium">
              <input type="checkbox" checked={agreed} disabled={!fare || !selectedSeats.length} onChange={(event) => setAgreed(event.target.checked)} className="h-5 w-5 accent-emerald-800" />
              I agree to this tariff
            </label>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="payment-heading">
            <Step number="05" title="Choose a mock payment" id="payment-heading" />
            <div className="mt-5 grid grid-cols-2 gap-2" role="group" aria-label="Payment method">
              {methods.map((method) => <button key={method.value} type="button" aria-pressed={paymentMethod === method.value} onClick={() => {setPaymentMethod(method.value); setCashGiven("");}} className={`min-h-20 rounded-2xl border p-3 text-left focus-visible:outline-2 focus-visible:outline-emerald-700 ${paymentMethod === method.value ? "border-emerald-800 bg-emerald-50" : "border-slate-200 bg-white"}`}><span className="block text-sm font-semibold">{method.label}</span><span className="mt-1 block text-xs text-slate-500">{method.detail}</span></button>)}
            </div>
            {paymentMethod === "cash" && <div className="mt-5"><label htmlFor="cash-given" className="block text-sm font-medium">Cash given in ETB <span className="font-normal text-slate-500">(optional)</span></label><input id="cash-given" type="number" min={totalETB} step="1" inputMode="numeric" value={cashGiven} onChange={(event) => setCashGiven(event.target.value)} placeholder={`e.g. ${totalETB + 20}`} className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base focus-visible:outline-2 focus-visible:outline-emerald-700" />{!cashValid ? <p className="mt-2 text-sm text-red-700" role="alert">Enter a whole ETB amount at least equal to the fare.</p> : changeDueETB !== null ? <p className="mt-2 text-sm font-medium text-emerald-800">Digital change due: {changeDueETB} ETB · preview only</p> : <p className="mt-2 text-xs text-slate-500">Enter an amount to preview change. No transfer will be sent.</p>}</div>}
          </section>
        </form>
      </div>
      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur"><div className="mx-auto flex max-w-2xl items-center gap-4"><div className="min-w-0 flex-1"><p className="text-xs text-slate-500">{selectedSeats.length} seat{selectedSeats.length === 1 ? "" : "s"} · total</p><p className="text-xl font-bold">{totalETB} ETB</p></div><button form="fare-form" type="submit" disabled={!canPay} className="min-h-12 rounded-2xl bg-emerald-800 px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">Confirm mock fare</button></div></div>
    </main>
  );
}

function Step({ number, title, id }: { number: string; title: string; id: string }) {
  return <div className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-800 text-xs font-semibold text-white">{number}</span><h2 id={id} className="text-lg font-semibold tracking-tight">{title}</h2></div>;
}

function Field({ label, id, value, onChange, options }: { label: string; id: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[] }) {
  return <div><label htmlFor={id} className="block text-sm font-medium">{label}</label><select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-emerald-700">{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>;
}

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return <div className="flex items-start justify-between gap-5"><span className="text-slate-500">{label}</span><span className="text-right font-medium">{value}</span></div>;
}
